import { describe, expect, it } from "vitest";
import { resolveNextWithGoal, safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/campaigns", "/profile?new=1", "/campaigns?goal=Autumn%20launch"])(
    "keeps same-origin path %s",
    (path) => {
      expect(safeRedirectPath(path, "/campaigns")).toBe(path);
    },
  );

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "javascript:alert(1)",
    "campaigns",
    "",
    null,
    undefined,
  ])("rejects %j", (value) => {
    expect(safeRedirectPath(value, "/campaigns")).toBe("/campaigns");
  });
});

describe("resolveNextWithGoal", () => {
  it("attaches trimmed goal onto the validated next path", () => {
    expect(resolveNextWithGoal("/campaigns", "  Autumn promo  ")).toBe(
      "/campaigns?goal=Autumn+promo",
    );
  });

  it("does not overwrite an existing goal query param on next", () => {
    expect(resolveNextWithGoal("/campaigns?goal=Existing", "Other")).toBe(
      "/campaigns?goal=Existing",
    );
  });

  it("falls back safely when next is unsafe", () => {
    expect(resolveNextWithGoal("https://evil.example", "Coffee launch")).toBe(
      "/campaigns?goal=Coffee+launch",
    );
    expect(resolveNextWithGoal(undefined, "")).toBe("/campaigns");
  });
});
