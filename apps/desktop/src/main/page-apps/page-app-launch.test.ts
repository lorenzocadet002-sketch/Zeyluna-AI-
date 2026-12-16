/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { describe, expect, it } from "vitest";
import { launchedPageAppId, launcherExecutable, pageAppArgument } from "./page-app-launch.js";

describe("launchedPageAppId", () => {
  it("reads the app a launcher started on Windows and Linux", () => {
    const argv = ["C:\\Zeyluna AI\\Zeyluna AI.exe", pageAppArgument("app_1-B")];
    expect(launchedPageAppId(argv, "win32")).toBe("app_1-B");
    expect(launchedPageAppId(argv, "linux")).toBe("app_1-B");
  });

  it("starts Zeyluna AI itself on macOS and for an id that is not plain", () => {
    expect(launchedPageAppId(["Zeyluna AI", "--page-app=app1"], "darwin")).toBeNull();
    expect(launchedPageAppId(["zeyluna", "--page-app=../app1"], "linux")).toBeNull();
    expect(launchedPageAppId(["zeyluna", "--page-app="], "linux")).toBeNull();
    expect(launchedPageAppId(["zeyluna"], "win32")).toBeNull();
  });
});

describe("launcherExecutable", () => {
  it("runs the AppImage when there is one, otherwise Zeyluna AI's own executable", () => {
    expect(
      launcherExecutable({ APPIMAGE: "/home/a/Zeyluna AI.AppImage" }, "/tmp/.mount/zeyluna"),
    ).toBe("/home/a/Zeyluna AI.AppImage");
    expect(launcherExecutable({}, "/opt/zeyluna/zeyluna")).toBe("/opt/zeyluna/zeyluna");
  });
});
