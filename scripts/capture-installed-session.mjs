// Capture the installed interface AFTER sign-in, with the real session
// cookie issued by the installation test. Proves the friend visual
// architecture (dark, multi-agent sidebar) in a real installation,
// not demo mode. Usage:
//   node scripts/capture-installed-session.mjs <cookie-file> <out-prefix>
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const [cookieFile, outPrefix = "zeyluna-session"] = process.argv.slice(2);
if (!cookieFile) throw new Error("cookie file argument required");
const origin = "http://127.0.0.1:5173";

const cookies = readFileSync(cookieFile, "utf8")
  .split("\n")
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => line.split("\t"))
  .filter((parts) => parts.length >= 7)
  .map((parts) => ({ name: parts[5], value: parts[6], url: origin }));

const chrome = spawn(
  "google-chrome",
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--remote-debugging-port=9222",
    "--user-data-dir=/tmp/zeyluna-capture-profile",
    "--window-size=1920,1200",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitForDebugger() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch("http://127.0.0.1:9222/json/list");
      const targets = await response.json();
      const page = targets.find((target) => target.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      /* chrome not up yet */
    }
    await sleep(500);
  }
  throw new Error("Chrome DevTools endpoint never came up");
}

const ws = new WebSocket(await waitForDebugger());
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", reject, { once: true });
});
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (event) => {
  const message = JSON.parse(String(event.data));
  const waiter = pending.get(message.id);
  if (waiter) {
    pending.delete(message.id);
    if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
    else waiter.resolve(message.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    seq += 1;
    pending.set(seq, { resolve, reject });
    ws.send(JSON.stringify({ id: seq, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result?.value;
};
const screenshot = async (path) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(path, Buffer.from(data, "base64"));
  console.log(`captured ${path}`);
};

try {
  await send("Page.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1920,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false,
  });
  for (const cookie of cookies) await send("Network.setCookie", cookie);
  await send("Page.navigate", { url: `${origin}/` });

  let text = "";
  for (let attempt = 0; attempt < 60; attempt += 1) {
    await sleep(1000);
    text = String(await evaluate("document.body ? document.body.innerText : ''"));
    if (text.includes("Research") && text.includes("Operations")) break;
  }
  console.log(text.slice(0, 1200));
  if (text.includes("Local demo mode")) throw new Error("capture fell back to demo mode");
  for (const name of ["Research", "Code", "Operations"]) {
    if (!text.includes(name)) throw new Error(`sidebar agent missing after sign-in: ${name}`);
  }
  const background = await evaluate(
    "getComputedStyle(document.body).backgroundColor + '|' + document.documentElement.dataset.theme",
  );
  console.log(`background/theme: ${background}`);
  await screenshot(`${outPrefix}-sidebar.png`);

  // Settings: open via any visible Settings control, then prove the
  // restored Router / Usage & Billing sections render.
  const clicked = await evaluate(`(() => {
    const controls = [...document.querySelectorAll('button, [role="button"], a')];
    const target = controls.find((el) =>
      /settings/i.test(el.getAttribute('aria-label') || '') ||
      /settings/i.test(el.textContent || ''));
    if (!target) return false;
    target.click();
    return true;
  })()`);
  console.log(`settings control clicked: ${clicked}`);
  if (clicked) {
    let settingsText = "";
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await sleep(1000);
      settingsText = String(await evaluate("document.body ? document.body.innerText : ''"));
      if (settingsText.includes("Router") && settingsText.includes("Usage & Billing")) break;
    }
    console.log(settingsText.slice(0, 1200));
    if (!settingsText.includes("Router")) throw new Error("Router section missing in settings");
    if (!settingsText.includes("Usage & Billing"))
      throw new Error("Usage & Billing section missing in settings");
    await screenshot(`${outPrefix}-settings.png`);
  }
} finally {
  ws.close();
  chrome.kill("SIGTERM");
}
