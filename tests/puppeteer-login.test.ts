/**
 * Unit tests for the OPTIONAL super-puppeteer login path.
 *
 * Never touches the network or a real browser: a fake super-puppeteer
 * module drives the flow, so the tests are deterministic and run without
 * the optional deps installed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { PinterestClient, PinterestError } from "../src/index.js";
import {
  loginWithPuppeteer,
  loadSuperPuppeteer,
  setSuperPuppeteerLoader,
  DEFAULT_LOGIN_SELECTORS,
  PINTEREST_LOGIN_URL,
} from "../src/resources/login-puppeteer.js";

/** Fake transport fetch: /v3/users/me/ returns a fixed user. */
function meFetchClient() {
  return new PinterestClient({
    baseUrl: "https://id.pinterest.com",
    fetchImpl: async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === "string" ? url : url.toString();
      // ApiResource GET carries the v3 route in the `data` query param.
      let opts: Record<string, unknown> | undefined;
      if (init?.body) {
        const form = new URLSearchParams(init.body.toString());
        const data = form.get("data");
        if (data) opts = (JSON.parse(decodeURIComponent(data)) as { options?: Record<string, unknown> }).options;
      } else {
        const qs = new URL(u).searchParams.get("data");
        if (qs) opts = (JSON.parse(decodeURIComponent(qs)) as { options?: Record<string, unknown> }).options;
      }
      const isMe = opts?.url === "/v3/users/me/";
      return new Response(
        JSON.stringify({
          resource_response: {
            status: "success",
            code: 0,
            message: "ok",
            endpoint_name: isMe ? "v3_get_user_handler" : "v3_search_pins",
            data: isMe
              ? { node_id: "VXNlcjo0Mg==", full_name: "Puppeteer User", email: "a@b.c" }
              : { results: [] },
          },
          client_context: {
            // Captured shape: the full user object rides in client_context.
            ...(isMe
              ? {
                  user: {
                    id: "42",
                    username: "puppeteer-user",
                    email: "a@b.c",
                    full_name: "Puppeteer User",
                  },
                }
              : {}),
          },
          resource: { name: "ApiResource", options: {} },
          request_identifier: "rid",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    },
  });
}

test("loadSuperPuppeteer without deps throws install hint", async () => {
  const restore = setSuperPuppeteerLoader(() => Promise.reject(new Error("Cannot find module 'super-puppeteer'")));
  try {
    await assert.rejects(
      () => loadSuperPuppeteer(),
      (err: unknown) =>
        err instanceof PinterestError &&
        err.message.includes("npm install super-puppeteer puppeteer"),
    );
  } finally {
    restore();
  }
});

test("loginWithPuppeteer drives form, polls _auth cookie, adopts session", async () => {
  const fieldsPresent = new Set([
    "#streamlined-login-email",
    "#streamlined-login-password",
    'form[aria-label="login form"] button[type="submit"]',
  ]);
  const page = {
    goto: async (url: string, opts?: { timeout?: number }) => {
      assert.equal(url, PINTEREST_LOGIN_URL);
      assert.ok((opts?.timeout ?? 0) > 0);
    },
    $: async (sel: string) => (fieldsPresent.has(sel) ? {} : null),
    waitForSelector: async (sel: string) => {
      assert.equal(sel, DEFAULT_LOGIN_SELECTORS.email);
    },
    type: async (sel: string, value: string, opts?: { delay?: number }) => {
      assert.ok(
        sel === "#streamlined-login-email" ||
          sel === "#streamlined-login-password",
      );
      assert.ok((opts?.delay ?? 0) > 0, "human-ish typing delay");
      assert.ok(value.length > 0);
    },
    click: async (sel: string) => {
      assert.equal(sel, 'form[aria-label="login form"] button[type="submit"]');
    },
    cookies: () => Promise.resolve(
      // First poll: not yet authed; second: logged in.
      stepCount++ === 0
        ? [{ name: "csrftoken", value: "abc" }, { name: "_auth", value: "0" }]
        : [
            { name: "csrftoken", value: "abc" },
            { name: "_auth", value: "1" },
            { name: "_pinterest_sess", value: "sess123" },
          ],
    ),
  };
  let stepCount = 0;
  const browser = { close: async () => {} };
  const restore = setSuperPuppeteerLoader(() =>
    Promise.resolve({
      launch: async () => ({ browser, page }),
    } as unknown as Awaited<ReturnType<typeof loadSuperPuppeteer>>),
  );
  try {
    const client = meFetchClient();
    const user = await loginWithPuppeteer(client, {
      usernameOrEmail: "user@example.com",
      password: "hunter2",
      timeoutMs: 2000,
    });
    assert.equal(user.id, "42");
    assert.equal(client.transport.isAuthenticated, true);
    assert.equal(client.transport.csrfToken, "abc");
    assert.equal(client.transport.cookies.get("_auth"), "1");
    assert.equal(client.transport.cookies.get("_pinterest_sess"), "sess123");
  } finally {
    restore();
  }
});

test("falls back from streamlined to classic selectors", async () => {
  // Page has the CLASSIC form: only #email/#password exist.
  const fieldsPresent = new Set(["#email", "#password", 'button[type="submit"]']);
  const page = {
    goto: async () => {},
    $: async (sel: string) => (fieldsPresent.has(sel) ? {} : null),
    waitForSelector: async () => {},
    type: async (sel: string, value: string, opts?: { delay?: number }) => {
      assert.ok(sel === "#email" || sel === "#password");
      assert.ok((opts?.delay ?? 0) > 0);
      assert.ok(value.length > 0);
    },
    click: async (sel: string) => {
      assert.equal(sel, 'button[type="submit"]');
    },
    cookies: () => Promise.resolve([
      { name: "_auth", value: "0" },
      { name: "_auth", value: "1" },
    ]),
  };
  const browser = { close: async () => {} };
  const restore = setSuperPuppeteerLoader(() =>
    Promise.resolve({
      launch: async () => ({ browser, page }),
    } as unknown as Awaited<ReturnType<typeof loadSuperPuppeteer>>),
  );
  try {
    const client = meFetchClient();
    const user = await loginWithPuppeteer(client, {
      usernameOrEmail: "u",
      password: "p",
      timeoutMs: 1000,
    });
    assert.equal(user.id, "42");
  } finally {
    restore();
  }
});

test("loginWithPuppeteer times out when _auth never flips", async () => {
  const page = {
    goto: async () => {},
    $: async (sel: string) => (["#streamlined-login-email", "#streamlined-login-password", 'form[aria-label="login form"] button[type="submit"]'].includes(sel) ? {} : null),
    waitForSelector: async () => {},
    type: async () => {},
    click: async () => {},
    cookies: () => Promise.resolve([{ name: "_auth", value: "0" }]),
  };
  const browser = { close: async () => {} };
  const restore = setSuperPuppeteerLoader(() =>
    Promise.resolve({
      launch: async () => ({ browser, page }),
    } as unknown as Awaited<ReturnType<typeof loadSuperPuppeteer>>),
  );
  try {
    const client = meFetchClient();
    await assert.rejects(
      () =>
        loginWithPuppeteer(client, {
          usernameOrEmail: "u",
          password: "p",
          timeoutMs: 400,
        }),
      (err: unknown) =>
        err instanceof PinterestError && err.message.includes("_auth=1"),
    );
  } finally {
    restore();
  }
});

test("browser is closed even when login fails", async () => {
  let closed = false;
  const page = {
    goto: async () => {},
    $: async (sel: string) => (["#streamlined-login-email", "#streamlined-login-password", 'form[aria-label="login form"] button[type="submit"]'].includes(sel) ? {} : null),
    waitForSelector: async () => {},
    type: async () => {},
    click: async () => {},
    cookies: () => Promise.resolve([{ name: "_auth", value: "0" }]),
  };
  const browser = { close: async () => { closed = true; } };
  const restore = setSuperPuppeteerLoader(() =>
    Promise.resolve({
      launch: async () => ({ browser, page }),
    } as unknown as Awaited<ReturnType<typeof loadSuperPuppeteer>>),
  );
  try {
    const client = meFetchClient();
    await assert.rejects(() =>
      loginWithPuppeteer(client, {
        usernameOrEmail: "u",
        password: "p",
        timeoutMs: 100,
      }),
    );
    assert.equal(closed, true);
  } finally {
    restore();
  }
});