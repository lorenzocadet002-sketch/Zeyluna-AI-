/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { describe, expect, it } from "vitest";
import { pageAppShortcut, windowsFileName } from "./windows-shortcut.js";

describe("pageAppShortcut", () => {
  it("starts Zeyluna AI as the app under the app's own identity and icon", () => {
    expect(
      pageAppShortcut({
        executable: "C:\\Programs\\zeyluna\\Zeyluna AI.exe",
        appId: "App_1",
        icon: "C:\\Data\\Zeyluna AI Apps\\App_1\\icon.ico",
        title: "Deal Tracker",
      }),
    ).toEqual({
      target: "C:\\Programs\\zeyluna\\Zeyluna AI.exe",
      args: "--page-app=App_1",
      appUserModelId: "dev.zeyluna.page-app.app-1",
      icon: "C:\\Data\\Zeyluna AI Apps\\App_1\\icon.ico",
      iconIndex: 0,
      description: "Deal Tracker",
    });
  });
});

describe("windowsFileName", () => {
  it("replaces what Windows refuses in file names", () => {
    expect(windowsFileName('Q3 <deals> "now"? *|')).toBe("Q3 -deals- -now-- --");
    expect(windowsFileName("Notes...")).toBe("Notes");
    expect(windowsFileName("con")).toBe("con_");
    expect(windowsFileName("CON.txt")).toBe("CON.txt_");
    expect(windowsFileName("...")).toBe("Page");
  });
});
