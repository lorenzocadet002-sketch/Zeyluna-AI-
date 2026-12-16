/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { configPath, loadConfig, saveConfig } from "./config.js";

it("saves the key readable by this user only, even over an open file", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "zeyluna-cli-"));
  const env = { XDG_CONFIG_HOME: base };
  try {
    const file = configPath(env);
    await mkdir(path.dirname(file), { mode: 0o755 });
    await writeFile(file, "{}", { mode: 0o644 });
    await saveConfig({ url: "https://zeyluna.example.test", key: "rkz_key" }, env);
    expect((await stat(file)).mode & 0o777).toBe(0o600);
    expect((await stat(path.dirname(file))).mode & 0o777).toBe(0o700);
    expect(await loadConfig(env)).toEqual({ url: "https://zeyluna.example.test", key: "rkz_key" });
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

it("uses the environment alone, whatever the saved file holds", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "zeyluna-cli-"));
  const env = {
    XDG_CONFIG_HOME: base,
    ZEYLUNA_URL: "https://zeyluna.example.test/",
    ZEYLUNA_API_KEY: "rkz_env",
  };
  try {
    await mkdir(path.dirname(configPath(env)));
    await writeFile(configPath(env), "not json");
    expect(await loadConfig(env)).toEqual({ url: "https://zeyluna.example.test", key: "rkz_env" });
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

it("never sends a saved key to a server only the environment names", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "zeyluna-cli-"));
  try {
    await saveConfig(
      { url: "https://zeyluna.example.test", key: "rkz_saved" },
      { XDG_CONFIG_HOME: base },
    );
    expect(
      await loadConfig({ XDG_CONFIG_HOME: base, ZEYLUNA_URL: "https://other.example.test" }),
    ).toBeNull();
    expect(
      await loadConfig({ XDG_CONFIG_HOME: base, ZEYLUNA_URL: "https://zeyluna.example.test/" }),
    ).toEqual({ url: "https://zeyluna.example.test", key: "rkz_saved" });
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

it("prefers ZEYLUNA_* environment names, ZEYLUNA_* only as fallback", async () => {
  const base = await mkdtemp(path.join(tmpdir(), "zeyluna-cli-"));
  try {
    expect(
      await loadConfig({
        XDG_CONFIG_HOME: base,
        ZEYLUNA_URL: "https://zeyluna.example.test/",
        ZEYLUNA_API_KEY: "zk_env",
        ZEYLUNA_URL: "https://other.example.test",
        ZEYLUNA_API_KEY: "rkz_env",
      }),
    ).toEqual({ url: "https://zeyluna.example.test", key: "zk_env" });
    expect(configPath({ XDG_CONFIG_HOME: base })).toContain(`${path.sep}zeyluna${path.sep}`);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});
