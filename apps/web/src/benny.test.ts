import { describe, expect, it } from "vite-plus/test";

import { BENNY_PHOTOS, bennyForSlot } from "./benny";

describe("bennyForSlot", () => {
  it("returns a stable photo for the same slot", () => {
    expect(bennyForSlot("sidebar")).toBe(bennyForSlot("sidebar"));
  });

  it("covers every photo across the chrome slots", () => {
    const slots = ["sidebar", "pairing", "auth", "hosted-empty", "about", "splash"];
    const used = new Set(slots.map((slot) => bennyForSlot(slot)));
    expect(used.size).toBe(BENNY_PHOTOS.length);
  });
});
