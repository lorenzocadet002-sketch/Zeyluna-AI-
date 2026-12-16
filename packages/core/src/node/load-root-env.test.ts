import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyLegacyEnvAliases, loadRootEnv } from "./load-root-env.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "zeyluna-env-test-"));
  writeFileSync(path.join(root, ".env"), "ZEYLUNA_TEST_ENV_SENTINEL=fixture\nDATA_DIR=./data\n");
  vi.spyOn(process, "cwd").mockReturnValue(root);
  vi.stubEnv("ZEYLUNA_TEST_ENV_SENTINEL", undefined);
  vi.stubEnv("DATA_DIR", undefined);
  vi.stubEnv("VERIFY_PROVIDERS", undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true });
});

describe("root environment loading", () => {
  it("does not import local configuration into test processes", () => {
    vi.stubEnv("NODE_ENV", "test");
    loadRootEnv();
    expect(process.env.ZEYLUNA_TEST_ENV_SENTINEL).toBeUndefined();
    expect(process.env.DATA_DIR).toBeUndefined();
  });

  it("loads development configuration and anchors relative data paths to its directory", () => {
    vi.stubEnv("NODE_ENV", "development");
    loadRootEnv();
    expect(process.env.ZEYLUNA_TEST_ENV_SENTINEL).toBe("fixture");
    expect(process.env.DATA_DIR).toBe(path.join(root, "data"));
  });

  it("reads no file when the host supplies the whole environment", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ZEYLUNA_ENV_FILE", "none");
    loadRootEnv();
    expect(process.env.ZEYLUNA_TEST_ENV_SENTINEL).toBeUndefined();
  });

  it("preserves configuration supplied by the caller", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ZEYLUNA_TEST_ENV_SENTINEL", "caller");
    loadRootEnv();
    expect(process.env.ZEYLUNA_TEST_ENV_SENTINEL).toBe("caller");
  });

  it("loads configuration when a live verification explicitly opts in", () => {
    vi.stubEnv("NODE_ENV", "test");
    loadRootEnv({ allowInTests: true });
    expect(process.env.ZEYLUNA_TEST_ENV_SENTINEL).toBe("fixture");
  });

  it("aliases legacy RAKAZO_* variables to ZEYLUNA_*, new name winning", () => {
    const env: NodeJS.ProcessEnv = {
      RAKAZO_HOST: "legacy.example.com",
      RAKAZO_ADMIN_EMAILS: "a@example.com",
      ZEYLUNA_ADMIN_EMAILS: "b@example.com",
    };
    applyLegacyEnvAliases(env);
    expect(env.ZEYLUNA_HOST).toBe("legacy.example.com");
    expect(env.ZEYLUNA_ADMIN_EMAILS).toBe("b@example.com");
  });
});
