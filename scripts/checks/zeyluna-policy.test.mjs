/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

test("local policy", () => {
  assert.equal(fs.existsSync("railway.json"), false);
  const r = fs.readFileSync("README.md", "utf8");
  assert.match(r, /Your infrastructure/);
  assert.match(r, /docs\/screenshots\/zeyluna\/01-conversation/);
  const c = JSON.parse(fs.readFileSync("apps/cli/package.json", "utf8"));
  assert.deepEqual(Object.keys(c.bin), ["zeyluna"]);
});
test("OAuth/CLI subscriptions locked, API keys and Usage RPM documented", () => {
  const routes = fs.readFileSync("apps/api/src/routes/models.ts", "utf8");
  assert.match(routes, /beginOAuth[\s\S]{0,200}assertZeylunaApiKeyOnly/);
  const catalog = fs.readFileSync("packages/adapters/src/runtime/pi/models/pi-models.ts", "utf8");
  assert.match(catalog, /zeylunaProviderBlocked\(provider\.id\)/);
  assert.match(catalog, /const oauth = false/);
  const docs = fs.readFileSync("docs/model-subscriptions.md", "utf8");
  assert.match(docs, /no personal AI subscription/i);
  assert.match(docs, /NVIDIA/);
  assert.match(docs, /provider side/i);
});
