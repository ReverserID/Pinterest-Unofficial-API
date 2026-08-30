/**
 * Unit tests for the pin-closeup endpoints captured during browse
 * exploration: PinResource/get, RelatedModulesResource/get,
 * UnifiedCommentsResource/get, AggregatedCommentResource/create, and the
 * `/ _/graphql/stream/` SSE parser.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { PinterestClient, parseEventStream, decodeDataParam } from "../src/index.js";

function fakeFetch(latest: { url: string; init: RequestInit; respond: unknown }) {
  return async (url: string, init: RequestInit) => {
    latest.url = url;
    latest.init = init;
    return new Response(JSON.stringify(latest.respond), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
}

function csrfClient(latest: { url: string; init: RequestInit; respond: unknown }) {
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );
  return client;
}

test("pins.get() builds PinResource request + parses v3_get_pin", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_get_pin",
        data: {
          id: "168251736077989542",
          node_id: "UGluOjE2ODI1MTczNjA3Nzk4OTU0Mg==",
          title: "punk reze",
          grid_title: "punk reze",
          description: " ",
          repin_count: 3646,
          share_count: 96,
          images: { "236x": { url: "https://i.pinimg.com/236x/8f/2b/02/x.jpg", width: 236, height: 307 } },
          board: { id: "168251804768223246", name: "Chainsaw man" },
        },
      },
      client_context: {},
      resource: { name: "PinResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = csrfClient(latest);

  const pin = await client.pins.get({ pinId: "168251736077989542" });

  const u = new URL(latest.url);
  assert.equal(u.pathname, "/resource/PinResource/get/");
  const data = decodeDataParam(u.searchParams.get("data") ?? "");
  // Captured option shape from PinResource/get.
  assert.deepEqual(data.options, {
    id: "168251736077989542",
    field_set_key: "auth_web_main_pin",
    add_fields: "pin.gen_ai_topics,pin.is_eligible_for_image_download,pin.is_eligible_for_ai_comparison,pin.has_hidden_inner_pin",
    noCache: true,
    fetch_visual_search_objects: false,
    get_page_metadata: false,
  });
  assert.equal(pin.id, "168251736077989542");
  assert.equal(pin.repin_count, 3646);
});

test("pins.related() filters pin modules out of the modules feed", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_related_modules_for_pin",
        data: [
          { story_type: "related_modules_header", type: "story", container_type: 13, title: { format: "More to explore" } },
          { type: "pin", id: "1", grid_title: "pin one", images: {} },
          { type: "pin", id: "2", grid_title: "pin two", images: {} },
        ],
      },
      client_context: {},
      resource: { name: "RelatedModulesResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = csrfClient(latest);

  const { modules, pins } = await client.pins.related({
    pinId: "1020839440597480647",
    contextPinIds: ["779545016810542047"],
  });

  assert.equal(modules.length, 3);
  assert.equal(pins.length, 2);
  assert.equal(pins[0]?.id, "1");
  assert.equal(pins[1]?.grid_title, "pin two");

  const u = new URL(latest.url);
  const data = decodeDataParam(u.searchParams.get("data") ?? "");
  assert.equal(data.options.pin_id, "1020839440597480647");
  assert.deepEqual(data.options.context_pin_ids, ["779545016810542047"]);
  assert.equal(data.options.page_size, 12);
});

test("pins.comments() reads the aggregated comment array from data", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_get_aggregated_pin_data_unified_comments",
        data: [
          {
            node_id: "QWdncmVnYXRlZENvbW1lbnQ6MzA3Nzg1MjUyODU2MzgzNDExMg==",
            id: "3077852528563834112",
            type: "aggregatedcomment",
            text: ".....Excellent. Bravo!",
            user: { id: "1052857356544912377", username: "Echo3033Sunrise", full_name: "Echo Sunrise" },
            reaction_counts: { "1": 6 },
          },
        ],
      },
      client_context: {},
      resource: { name: "UnifiedCommentsResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = csrfClient(latest);

  const { comments } = await client.pins.comments({
    aggregatedPinId: "3017118174056343488",
    pageSize: 10,
  });

  const u = new URL(latest.url);
  assert.equal(u.pathname, "/resource/UnifiedCommentsResource/get/");
  const data = decodeDataParam(u.searchParams.get("data") ?? "");
  assert.equal(data.options.aggregated_pin_id, "3017118174056343488");
  assert.equal(data.options.page_size, 10);
  assert.equal(data.options.redux_normalize_feed, true);

  assert.equal(comments.length, 1);
  assert.equal(comments[0]?.text, ".....Excellent. Bravo!");
  assert.equal(comments[0]?.user?.username, "Echo3033Sunrise");
});

test("pins.addComment() POSTs the captured AggregatedCommentResource payload", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_comment",
        data: { id: "77", type: "aggregatedcomment", text: "aheuuu" },
      },
      client_context: {},
      resource: { name: "AggregatedCommentResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = csrfClient(latest);

  const comment = await client.pins.addComment({
    pinId: "168251736077989542",
    aggregatedPinId: "3017118174056343488",
    text: "aheuuu\n",
  });

  assert.equal(latest.init.method, "POST");
  const form = new URLSearchParams(latest.init.body?.toString());
  const data = decodeDataParam(form.get("data") ?? "");
  // Captured: { force:false, objectId:<aggregated_pin_id>, pinId:<pin_id>,
  //            tags:"[]", text:"aheuuu\n" }
  assert.deepEqual(data.options, {
    force: false,
    objectId: "3017118174056343488",
    pinId: "168251736077989542",
    tags: "[]",
    text: "aheuuu\n",
  });
  assert.equal(comment.id, "77");
});

test("parseEventStream extracts SSE JSON frames (CloseupDetailQuery capture)", () => {
  const body = [
    'event: message',
    'data: {"data":{"v3GetPinQueryv2":{"__typename":"PinResponse","data":{"entityId":"1020839440597480647"}}}}',
    "",
    "event: message",
    'data: {"data":{"other":{"x":1}}}',
    "",
    ": keepalive comment",
    "",
  ].join("\n");

  const frames = parseEventStream(body);
  assert.equal(frames.length, 2);
  // @ts-expect-error — cast in test
  assert.equal(frames[0]?.data.v3GetPinQueryv2.data.entityId, "1020839440597480647");
  // @ts-expect-error — cast in test
  assert.equal(frames[1]?.data.other.x, 1);
});

test("graphqlStream() sends to /_/graphql/stream/ and parses frames", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: "event: message\ndata: {\"data\":{\"v3GetPinQueryv2\":{\"__typename\":\"PinResponse\"}}}\n\n",
  };
  const client = new PinterestClient({
    fetchImpl: async (url: string, init: RequestInit) => {
      latest.url = url;
      latest.init = init;
      return new Response(latest.respond as string, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    },
  });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const frames = await client.graphqlStream({
    operationName: "CloseupDetailQuery",
    queryHash: "e2e965c04f393de986c12dc43a8963d9913ddd73cb858242c58fbf32e8b333ef",
    variables: { pinId: "1020839440597480647", isAuth: true },
  });

  assert.equal(latest.url.endsWith("/_/graphql/stream/"), true);
  const headers = new Headers(latest.init.headers as HeadersInit);
  assert.equal(headers.get("accept"), "text/event-stream");
  assert.equal(headers.get("x-pinterest-graphql-name"), "CloseupDetailQuery");
  assert.equal(frames.length, 1);
});