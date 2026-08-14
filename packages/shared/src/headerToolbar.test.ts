import { ProjectId, type ServerProviderSkill, type Spell } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  buildSpellCastPrompt,
  emptyHeaderToolbar,
  resolveHeaderToolbar,
  withAddedPersonalSpell,
  withAddedProjectSpell,
  withMovedLayoutItem,
  withRemovedPersonalSpell,
  withToggledHiddenBuiltin,
} from "./headerToolbar.ts";

const personalReview: ServerProviderSkill = {
  name: "review",
  path: "/Users/theo/.claude/skills/review/SKILL.md",
  scope: "user",
  enabled: true,
};

const projectCommit: ServerProviderSkill = {
  name: "commit",
  path: "/workspace/.claude/skills/commit/SKILL.md",
  scope: "project",
  enabled: true,
};

const disabledPersonal: ServerProviderSkill = {
  name: "summarize",
  path: "/Users/theo/.claude/skills/summarize/SKILL.md",
  scope: "user",
  enabled: false,
};

const projectId = ProjectId.make("proj_1");

function spell(id: string, skillName: string): Spell {
  return { id, skillName };
}

describe("buildSpellCastPrompt", () => {
  it("sends the skill token with a trailing space when the composer is empty", () => {
    expect(buildSpellCastPrompt({ skillName: "review", draft: "  " })).toBe("$review ");
  });

  it("prepends the skill token to a draft", () => {
    expect(buildSpellCastPrompt({ skillName: "review", draft: "focus on auth" })).toBe(
      "$review\n\nfocus on auth",
    );
  });
});

describe("resolveHeaderToolbar", () => {
  it("keeps the default builtin order when no spells are configured", () => {
    const resolved = resolveHeaderToolbar({
      toolbar: emptyHeaderToolbar(),
      projectId: projectId,
      skills: [personalReview, projectCommit],
    });
    expect(resolved.map((item) => (item.kind === "builtin" ? item.id : item.kind))).toEqual([
      "scripts",
      "openIn",
      "git",
    ]);
  });

  it("expands personal spells and only this project's spells", () => {
    let toolbar = withAddedPersonalSpell(emptyHeaderToolbar(), spell("review", "review"));
    toolbar = withAddedProjectSpell(toolbar, projectId, spell("commit", "commit"));
    toolbar = withAddedProjectSpell(toolbar, ProjectId.make("proj_other"), spell("other", "other"));

    const resolved = resolveHeaderToolbar({
      toolbar,
      projectId,
      skills: [personalReview, projectCommit],
    });

    expect(
      resolved.map((item) =>
        item.kind === "spell" ? `${item.shelf}:${item.spell.skillName}` : item.id,
      ),
    ).toEqual(["personal:review", "project:commit", "scripts", "openIn", "git"]);
  });

  it("hides builtins and keeps a missing personal spell in layout as unavailable", () => {
    let toolbar = withAddedPersonalSpell(emptyHeaderToolbar(), spell("review", "review"));
    toolbar = withToggledHiddenBuiltin(toolbar, "git");

    const resolved = resolveHeaderToolbar({
      toolbar,
      projectId,
      skills: [projectCommit],
    });

    const review = resolved.find((item) => item.kind === "spell");
    expect(review?.kind === "spell" && review.availability.status).toBe("missing");
    expect(resolved.some((item) => item.kind === "builtin" && item.id === "git")).toBe(false);
  });

  it("marks disabled skills as unavailable without dropping the button", () => {
    const toolbar = withAddedPersonalSpell(emptyHeaderToolbar(), spell("summarize", "summarize"));
    const resolved = resolveHeaderToolbar({
      toolbar,
      projectId: null,
      skills: [disabledPersonal],
    });
    expect(resolved[0]?.kind === "spell" && resolved[0].availability.status).toBe("disabled");
  });

  it("appends personal spells missing from a stale layout", () => {
    const toolbar = {
      ...withAddedPersonalSpell(emptyHeaderToolbar(), spell("review", "review")),
      layout: emptyHeaderToolbar().layout,
    };
    const resolved = resolveHeaderToolbar({
      toolbar,
      projectId: null,
      skills: [personalReview],
    });
    expect(resolved.some((item) => item.kind === "spell" && item.spell.id === "review")).toBe(true);
  });
});

describe("header toolbar mutations", () => {
  it("does not duplicate a personal spell by skill name", () => {
    const first = withAddedPersonalSpell(emptyHeaderToolbar(), spell("review", "review"));
    const second = withAddedPersonalSpell(first, spell("review-2", "review"));
    expect(second.spells).toHaveLength(1);
  });

  it("moves layout items", () => {
    const toolbar = withMovedLayoutItem(emptyHeaderToolbar(), 3, 0);
    expect(toolbar.layout[0]).toEqual({ kind: "builtin", id: "git" });
  });

  it("removes a personal spell from both the list and layout", () => {
    const added = withAddedPersonalSpell(emptyHeaderToolbar(), spell("review", "review"));
    const removed = withRemovedPersonalSpell(added, "review");
    expect(removed.spells).toHaveLength(0);
    expect(removed.layout.some((item) => item.kind === "spell")).toBe(false);
  });
});
