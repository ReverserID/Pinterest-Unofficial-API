/**
 * Live puppeteer login verification.
 *
 * Opens a real (headful) stealth-patched Chrome, logs into Pinterest via
 * the web form, adopts the session into the SDK, then proves the session
 * works by calling authenticated endpoints.
 *
 * Run:
 *   PIN_EMAIL=... PIN_PASSWORD=... npx tsx scripts/live-puppeteer-login.ts
 *
 * A Chrome window opens — that is expected (headless triggers bot checks).
 * If Pinterest serves an Arkose captcha, the script reports it; solving
 * captchas is out of scope.
 */
import { PinterestClient } from "../src/index.js";

const email = process.env.PIN_EMAIL;
const password = process.env.PIN_PASSWORD;
if (!email || !password) {
  console.error("set PIN_EMAIL and PIN_PASSWORD first");
  process.exit(1);
}

const client = new PinterestClient();

try {
  const user = await client.auth.loginWithPuppeteer({
    usernameOrEmail: email,
    password,
    timeoutMs: 120_000,
  });
  console.log("login user:", JSON.stringify({
    id: user.id,
    username: user.username,
    email: user.email,
  }));

  console.log("isAuthenticated:", client.isAuthenticated);
  console.log("csrfToken:", client.csrfToken ? "present" : "missing");

  // Authenticated endpoints must now work without extra headers
  const me = await client.users.me();
  console.log("me():", JSON.stringify({
    id: me.id,
    username: me.username,
    email: me.email,
  }));

  const feed = await client.feed.homeFeed();
  console.log("homefeed pins:", feed.pins.length, "bookmark:", feed.bookmark ? "present" : "absent");

  const boards = await client.boards.list({ username: user.username ?? me.username ?? "" });
  console.log("boards:", boards.length);

  console.log("\n--- live puppeteer login PASSED ---");
} catch (err) {
  console.error("\n--- live puppeteer login FAILED ---");
  console.error(err);
  process.exitCode = 1;
}