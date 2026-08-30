/**
 * Live smoke test — real network against Pinterest.
 *
 * Proves the SDK's wire format is accepted by the live API (not only
 * cold-starts from fixtures). Uses only public/anonymous endpoints:
 * bootstrap (seed csrftoken) → search pins → typeahead → board feed
 * via the v3 ApiResource proxy. Optional login by env vars:
 *
 *   PIN_EMAIL=... PIN_PASSWORD=... node --import tsx tests/live.test.ts
 *
 * Add PIN_ARKOSE_TOKEN/PIN_RECAPTCHA_TOKEN to exercise the full login
 * flow (challenge tokens are required by Pinterest's bot protection).
 */
import { PinterestClient } from "../src/index.js";

function log(label: string, value: unknown): void {
  const json =
    typeof value === "string" ? value : JSON.stringify(value, null, 0);
  console.log(`\n=== ${label} ===\n${json.slice(0, 800)}`);
}

const client = new PinterestClient();

async function main(): Promise<void> {
  log("bootstrap (guest session)", "fetching homepage to seed csrftoken…");
  await client.bootstrap();
  log("csrfToken", client.csrfToken ?? "<missing>");
  log("isAuthenticated", String(client.isAuthenticated));

  const search = await client.search.searchPins({ query: "anime cats" });
  const searchData = search.data;
  log(
    "search pins",
    `endpoint=${search ? "ok" : "missing"} results=${searchData.results.length} rankedGuides=${searchData.rankedGuides.length} bookmark=${search.bookmark ? "present" : "absent"}`,
  );
  if (searchData.results.length > 0) {
    const first = searchData.results[0];
    log(
      "first pin",
      JSON.stringify({
        id: first.id,
        title: first.grid_title ?? first.title ?? null,
        domain: first.domain ?? null,
        image: first.images?.["236x"]?.url ?? null,
      }),
    );
  }

  const typeahead = await client.search.typeahead("anime");
  log("typeahead", typeahead);

  // v3 REST proxy — public endpoint (captured pre-login: compliance requirements)
  const compliance = await client.feed.v3<Record<string, unknown>>({
    url: "/v3/compliance_requirements/",
    data: {},
  });
  log("v3 proxy (compliance_requirements)", compliance);

  // users/metadata requires auth — covered behind the optional login block.

  // Optional: full login flow (needs challenge tokens in the wild)
  const email = process.env.PIN_EMAIL;
  const password = process.env.PIN_PASSWORD;
  if (email && password) {
    log("login", "attempting login…");
    const user = await client.auth.login({
      usernameOrEmail: email,
      password,
      arkoseSessionToken: process.env.PIN_ARKOSE_TOKEN,
      recaptchaV3Token: process.env.PIN_RECAPTCHA_TOKEN,
    });
    log(
      "login result",
      JSON.stringify({
        id: user.id,
        username: user.username,
        email: user.email,
        authenticated: client.isAuthenticated,
      }),
    );
  } else {
    log(
      "login",
      "skipped (set PIN_EMAIL/PIN_PASSWORD [+ PIN_ARKOSE_TOKEN + PIN_RECAPTCHA_TOKEN] to exercise)",
    );
  }

  console.log("\n--- live smoke test PASSED ---");
}

main().catch((err) => {
  console.error("--- live smoke test FAILED ---");
  console.error(err);
  process.exitCode = 1;
});