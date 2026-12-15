/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

// Zeyluna is the only public name. The former name may appear discreetly in
// NOTICE (attribution) and in deep internal identifiers kept for compatibility
// (@rakazo/* packages, RAKAZO_* env fallback, bundle ids, storage keys).
const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
const visible = files.filter(
  (f) =>
    f !== "NOTICE" &&
    (/\.(md|mdx)$/.test(f) || f.startsWith("docs/") || f.startsWith(".github/ISSUE_TEMPLATE/")),
);

test("visible docs carry no former product name", () => {
  const offenders = visible.filter((f) => {
    try {
      return /(?<![A-Za-z])Rakazo(?![A-Za-z])/.test(readFileSync(f, "utf8"));
    } catch {
      return false;
    }
  });
  assert.deepEqual(offenders, []);
});

test("CLI command is zeyluna only", () => {
  const pkg = JSON.parse(readFileSync("apps/cli/package.json", "utf8"));
  assert.deepEqual(Object.keys(pkg.bin), ["zeyluna"]);
});

test("desktop and mobile public names are Zeyluna AI", () => {
  const desktop = JSON.parse(readFileSync("apps/desktop/package.json", "utf8"));
  assert.equal(desktop.productName, "Zeyluna AI");
  assert.equal(desktop.build.linux.executableName, "zeyluna");
  const mobile = JSON.parse(readFileSync("apps/mobile/app.json", "utf8"));
  assert.equal(mobile.expo.name, "Zeyluna AI");
});

test("NOTICE keeps the discreet attribution", () => {
  assert.match(readFileSync("NOTICE", "utf8"), /Certains composants proviennent du projet Rakazo/);
});
