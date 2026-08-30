/**
 * Unit tests: SDK wire format must match the captured Pinterest traffic,
 * and response parsing must extract the shapes observed in captures.
 *
 * These tests never hit the network — they exercise the transport's
 * URL/body construction and envelope parsing against captured fixtures.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { PinterestClient, decodeDataParam, PinterestResourceError } from "../src/index.js";
import {
  capturedLogin,
  capturedSearchRequest,
  capturedPagedSearch,
  capturedBoardCreate,
  capturedHomefeed,
} from "./fixtures.js";

/** Fake fetch impl: records the request, returns a canned JSON envelope. */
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

/** Decode a form-urlencoded body into a plain object. */
function parseFormBody(body: string | undefined): Record<string, string> {
  assert.ok(body !== undefined, "expected a form body");
  const out: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(body)) out[k] = v;
  return out;
}

test("search GET builds the exact captured data param", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_search_pins",
        data: {
          clientTrackingParams: "x",
          nag: {},
          shouldAppendGlobalSearch: false,
          results: [],
          rankedGuides: [],
          sensitivity: {},
          oneBarModules: [],
          queryL1VerticalIds: [],
        },
      },
      client_context: {},
      resource: { name: "BaseSearchResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({
    fetchImpl: fakeFetch(latest),
    baseUrl: "https://id.pinterest.com",
  });
  // Bootstrap: seed csrftoken cookie before any resource call.
  client.transport.cookies.store(
    ["csrftoken=633a590a637dce0afefbc6836e0c57b5; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const search = await client.search.searchPins({ query: "anime" });

  const u = new URL(latest.url);
  assert.equal(u.pathname, "/resource/BaseSearchResource/get/");
  assert.equal(u.searchParams.get("source_url"), "/search/pins/?q=anime&rs=typed");

  const data = decodeDataParam(u.searchParams.get("data") ?? "");
  const expected = capturedSearchRequest.data;
  assert.deepEqual(
    {
      query: data.options.query,
      scope: data.options.scope,
      rs: data.options.rs,
      appliedProductFilters: data.options.appliedProductFilters,
    },
    {
      query: expected.options.query,
      scope: expected.options.scope,
      rs: expected.options.rs,
      appliedProductFilters: expected.options.appliedProductFilters,
    },
  );
  assert.deepEqual(data.context, {});
});

test("paged search uses POST with bookmarks passed through", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_search_pins",
        data: {
          clientTrackingParams: "x",
          nag: {},
          shouldAppendGlobalSearch: false,
          results: [],
          rankedGuides: [],
          sensitivity: {},
          oneBarModules: [],
          queryL1VerticalIds: [],
        },
      },
      client_context: {},
      resource: { name: "BaseSearchResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=tok; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  await client.search.searchPins({
    query: "anime",
    bookmarks: capturedPagedSearch.bookmarks,
  });

  assert.equal(latest.init.method, "POST");
  const form = parseFormBody(latest.init.body?.toString());
  const data = decodeDataParam(form["data"]);
  assert.deepEqual(data.options.bookmarks, capturedPagedSearch.bookmarks);
  assert.equal(form["source_url"], "/search/pins/?q=anime&rs=typed");
});

test("login POST matches captured fields", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_login_user",
        data: {
          token_type: "bearer",
          user: { id: "1", username: "u", email: "e@x.com" },
        },
      },
      client_context: {},
      resource: { name: "UserSessionResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const user = await client.auth.login({
    usernameOrEmail: "cp@imtaqin.id",
    password: "REDACTED",
    app_type_from_client: 5,
    ui_component: "home_page.Login",
    handler: "www/index.js",
  });

  assert.equal(latest.init.method, "POST");
  const form = parseFormBody(latest.init.body?.toString());
  const data = decodeDataParam(form["data"]);
  assert.equal(data.options.username_or_email, capturedLogin.options.username_or_email);
  assert.equal(data.options.get_user, true);
  assert.equal(data.options.app_type_from_client, 5);
  assert.deepEqual(data.context, {});
  assert.equal(user.id, "1");
});

test("board create POST matches captured payload", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_board",
        data: { id: "42", name: "Anime" },
      },
      client_context: {},
      resource: { name: "BoardResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  await client.boards.create({
    name: "Anime",
    description: "",
    privacy: "public",
    collabBoardEmail: true,
    source: "board_picker",
  });

  assert.equal(latest.init.method, "POST");
  const form = parseFormBody(latest.init.body?.toString());
  const data = decodeDataParam(form["data"]);
  assert.deepEqual(data.options, capturedBoardCreate.options);
  assert.equal(form["source_url"], "/pin-creation-tool/");
});

test("homefeed request carries field_set_key + bookmarks", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_home_feed",
        data: [],
        bookmark: "NextCursor",
      },
      client_context: {},
      resource: { name: "UserHomefeedResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const feed = await client.feed.homeFeed({
    bookmarks: capturedHomefeed.options.bookmarks,
  });

  assert.equal(latest.init.method, "POST");
  const form = parseFormBody(latest.init.body?.toString());
  const data = decodeDataParam(form["data"]);
  assert.deepEqual(data.options, capturedHomefeed.options);
  assert.deepEqual(feed.pins, []);
  assert.equal(feed.bookmark, "NextCursor");
});

test("non-success envelope raises PinterestResourceError", async () => {
  const client = new PinterestClient({
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          resource_response: {
            status: "error",
            code: 1,
            message: "CSRF failed",
            endpoint_name: "v3_search_pins",
            data: null,
          },
        }),
        { status: 200 },
      ),
  });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );
  await assert.rejects(
    () => client.search.searchPins({ query: "x" }),
    (err: unknown) =>
      err instanceof PinterestResourceError &&
      err.message.includes("CSRF failed") &&
      err.status === "error",
  );
});

test("csrf header mirrors the csrftoken cookie", async () => {
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_search_pins",
        data: {
          clientTrackingParams: "x",
          nag: {},
          shouldAppendGlobalSearch: false,
          results: [],
          rankedGuides: [],
          sensitivity: {},
          oneBarModules: [],
          queryL1VerticalIds: [],
        },
      },
      client_context: {},
      resource: { name: "BaseSearchResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=T0KEN1; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  await client.search.searchPins({ query: "anime" });
  const headers = new Headers(latest.init.headers as HeadersInit);
  assert.equal(headers.get("x-csrftoken"), "T0KEN1");
  assert.equal(headers.get("x-pinterest-appstate"), "active");
});

test("users.me() reads the full user from client_context (captured shape)", async () => {
  // Captured: /v3/users/me/ → resource_response.data = flattened fields,
  // client_context.user = full user object.
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_get_user_handler",
        data: {
          node_id: "VXNlcjoxMDg0NTIzMjkxNDI1MDcyODU1",
          full_name: "Cp",
          email: "cp@imtaqin.id",
        },
      },
      client_context: {
        user: {
          id: "1084523291425072855",
          username: "cp1456",
          full_name: "Cp",
          email: "cp@imtaqin.id",
          pin_count: 0,
        },
      },
      resource: { name: "ApiResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const me = await client.users.me();
  assert.equal(me.id, "1084523291425072855");
  assert.equal(me.username, "cp1456");
  assert.equal(me.email, "cp@imtaqin.id");
});

test("users.get() returns the user object directly from data (captured shape)", async () => {
  // Captured: UserResource/get with field_set_key=profile → data IS the user.
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_get_user_handler",
        data: {
          id: "1084523291425072855",
          username: "cp1456",
          full_name: "Cp",
          follower_count: 0,
        },
      },
      client_context: {},
      resource: { name: "UserResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const user = await client.users.get({ username: "cp1456", fieldSetKey: "profile" });
  assert.equal(user.id, "1084523291425072855");
  assert.equal(user.username, "cp1456");

  // The request must carry the field_set_key we asked for.
  const u = new URL(latest.url);
  const data = decodeDataParam(u.searchParams.get("data") ?? "");
  assert.equal(data.options.username, "cp1456");
  assert.equal(data.options.field_set_key, "profile");
});

test("boards.list() returns the board array straight from data (captured shape)", async () => {
  // Captured: BoardsResource/get → endpoint v3_user_profile_boards_feed,
  // resource_response.data IS the array of boards.
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_user_profile_boards_feed",
        data: [
          { id: "6225524171805574746", name: "Anime", url: "/chalhahora/_quick_creates/", pin_count: 1 },
        ],
      },
      client_context: {},
      resource: { name: "BoardsResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const boards = await client.boards.list({ username: "cp1456", pageSize: 1 });
  assert.equal(boards.length, 1);
  assert.equal(boards[0]?.name, "Anime");
  assert.equal(boards[0]?.pin_count, 1);

  const u = new URL(latest.url);
  const data = decodeDataParam(u.searchParams.get("data") ?? "");
  assert.deepEqual(data.options, {
    page_size: 1,
    privacy_filter: "all",
    sort: "last_pinned_to",
    username: "cp1456",
  });
});

test("boards.picker() reads all_boards + create_suggestions (captured shape)", async () => {
  // Captured: BoardPickerBoardsResource/get → data = {
  //   all_boards: [], boards_shortlist: [], create_suggestions: [...] }.
  const latest: { url: string; init: RequestInit; respond: unknown } = {
    url: "",
    init: {},
    respond: {
      resource_response: {
        status: "success",
        code: 0,
        message: "ok",
        endpoint_name: "v3_user_profile_boards_feed",
        data: {
          all_boards: [
            { id: "1", name: "My Board", url: "/u/board/" },
          ],
          boards_shortlist: [],
          create_suggestions: ["Places to Visit", "Stuff to Buy"],
        },
      },
      client_context: {},
      resource: { name: "BoardPickerBoardsResource", options: {} },
      request_identifier: "rid",
    },
  };
  const client = new PinterestClient({ fetchImpl: fakeFetch(latest) });
  client.transport.cookies.store(
    ["csrftoken=c; path=/; domain=id.pinterest.com"],
    "id.pinterest.com",
  );

  const picker = await client.boards.picker({ filter: "all" });
  assert.equal(picker.boards.length, 1);
  assert.equal(picker.boards[0]?.name, "My Board");
  assert.deepEqual(picker.createSuggestions, ["Places to Visit", "Stuff to Buy"]);
});