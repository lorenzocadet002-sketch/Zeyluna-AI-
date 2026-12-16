import { describe, expect, it } from "vitest";
import { isSkinInterfacePath } from "./skin-interface.js";

describe("skin interface routes", () => {
  it("serves the friend's visual interface on the main chat addresses", () => {
    for (const path of ["/", "/app", "/app/", "/app/bot-1", "/app/g/group-1"]) {
      expect(isSkinInterfacePath(path)).toBe(true);
    }
  });

  it("keeps account pages and existing features on the established interface", () => {
    for (const path of [
      "/sign-in",
      "/sign-up",
      "/forgot-password",
      "/admin",
      "/onboarding",
      "/app/mail",
      "/app/calendar",
      "/app/board",
      "/app/collections",
      "/app/artifacts",
      "/app/x/link-1",
      "/app/c/conversation-1",
      "/api/auth/get-session",
      "/rpc",
    ]) {
      expect(isSkinInterfacePath(path)).toBe(false);
    }
  });
});
