/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

// Zeyluna is the only product name in code and files. The former name may appear
// only in legal attribution (LICENSE, NOTICE, THIRD-PARTY-NOTICES.md), in
// historical database migrations, and in the irreducible compatibility aliases:
// the rakazo_app database role, the legacy hosted domain, the upstream
// repository URL, and compat-shim fallbacks for pre-rename installs.
const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
const legal = new Set(["LICENSE", "NOTICE", "THIRD-PARTY-NOTICES.md"]);
const aliasTokens = ["rakazo_app", "app.rakazo.com", "github.com/elie222/rakazo"];
const aliasFiles = new Set([
  "apps/api/src/auth/trusted-origins.ts",
  "apps/desktop/src/main/this-computer/local-stack.ts",
  "packages/auth/src/index.ts",
  "packages/core/src/node/load-root-env.ts",
  "packages/core/src/node/load-root-env.test.ts",
  "scripts/checks/zeyluna-branding.test.mjs",
  "CHANGELOG.md",
]);

test("no former product name outside legal attribution and aliases", () => {
  const offenders = files.filter((f) => {
    if (legal.has(f) || aliasFiles.has(f)) return false;
    if (f.startsWith("packages/db/prisma/migrations/")) return false;
    let text;
    try {
      text = readFileSync(f, "utf8");
    } catch {
      return false;
    }
    if (text.includes("\0")) return false;
    for (const token of aliasTokens) text = text.split(token).join("");
    return /rakazo/i.test(text);
  });
  assert.deepEqual(offenders, []);
});

test("no file or directory name carries the former product name", () => {
  assert.deepEqual(
    files.filter((f) => /rakazo/i.test(f)),
    [],
  );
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
  assert.match(readFileSync("NOTICE", "utf8"), /Some components come from the Rakazo project/);
});
