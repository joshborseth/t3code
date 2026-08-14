import { describe, expect, it } from "vite-plus/test";

import { BENNY_PHOTOS, bennyForSlot } from "./benny";

describe("bennyForSlot", () => {
  it("returns a stable photo for the same slot", () => {
    expect(bennyForSlot("sidebar")).toBe(bennyForSlot("sidebar"));
  });

  it("picks a known photo and varies across chrome slots", () => {
    const slots = ["sidebar", "pairing", "auth", "hosted-empty", "about", "splash", "no-projects"];
    const used = slots.map((slot) => bennyForSlot(slot));
    expect(BENNY_PHOTOS).toContain(used[0]);
    expect(new Set(used).size).toBeGreaterThan(1);
  });
});
