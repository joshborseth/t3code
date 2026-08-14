import { describe, expect, it } from "vite-plus/test";

import { buildSpell, commandForSpell, nextSpellId, spellIdFromCommand } from "./spells";

describe("spells helpers", () => {
  it("builds and parses spell cast commands", () => {
    const command = commandForSpell("review");
    expect(command).toBe("spell.review.cast");
    expect(spellIdFromCommand(command)).toBe("review");
    expect(spellIdFromCommand("terminal.toggle")).toBeNull();
  });

  it("slugifies and dedupes spell ids", () => {
    expect(nextSpellId("Review Follow Up", [])).toBe("review-follow-up");
    expect(nextSpellId("Review Follow Up", ["review-follow-up"])).toBe("review-follow-up-2");
    expect(nextSpellId("!!!", [])).toBe("spell");
  });

  it("omits an empty label", () => {
    expect(buildSpell("review", "review")).toEqual({ id: "review", skillName: "review" });
    expect(buildSpell("review", "review", "Code review")).toEqual({
      id: "review",
      skillName: "review",
      label: "Code review",
    });
  });
});
