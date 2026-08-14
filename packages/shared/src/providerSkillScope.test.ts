import { describe, expect, it } from "vite-plus/test";

import {
  classifyProviderSkillShelf,
  formatProviderSkillDisplayName,
  formatProviderSkillInstallSource,
} from "./providerSkillScope.ts";

describe("classifyProviderSkillShelf", () => {
  it("treats user, personal, system, admin, and plugin skills as personal", () => {
    expect(
      classifyProviderSkillShelf({
        path: "/Users/theo/.claude/skills/review/SKILL.md",
        scope: "user",
      }),
    ).toBe("personal");
    expect(
      classifyProviderSkillShelf({
        path: "/Users/theo/.agents/skills/review/SKILL.md",
        scope: "personal",
      }),
    ).toBe("personal");
    expect(
      classifyProviderSkillShelf({
        path: "/usr/local/share/codex/skills/imagegen/SKILL.md",
        scope: "system",
      }),
    ).toBe("personal");
    expect(
      classifyProviderSkillShelf({
        path: "/Users/theo/.codex/plugins/cache/openai-curated/github/skills/gh-fix-ci/SKILL.md",
        scope: "user",
      }),
    ).toBe("personal");
  });

  it("treats project, repo, workspace, and local skills as project", () => {
    expect(
      classifyProviderSkillShelf({
        path: "/workspace/.claude/skills/review/SKILL.md",
        scope: "project",
      }),
    ).toBe("project");
    expect(
      classifyProviderSkillShelf({
        path: "/workspace/.codex/skills/review/SKILL.md",
        scope: "repo",
      }),
    ).toBe("project");
  });

  it("infers personal from a home skills path when scope is missing", () => {
    expect(
      classifyProviderSkillShelf({
        path: "/Users/theo/.claude/skills/mystery/SKILL.md",
      }),
    ).toBe("personal");
    expect(
      classifyProviderSkillShelf({
        path: "C:/Users/theo/.codex/skills/mystery/SKILL.md",
      }),
    ).toBe("personal");
  });

  it("treats missing or unknown scope as project so repo skills stay local", () => {
    expect(
      classifyProviderSkillShelf({
        path: "/workspace/.claude/skills/mystery/SKILL.md",
      }),
    ).toBe("project");
    expect(
      classifyProviderSkillShelf({
        path: "/Users/theo/code/app/.claude/skills/mystery/SKILL.md",
      }),
    ).toBe("project");
    expect(
      classifyProviderSkillShelf({
        path: "/workspace/.claude/skills/mystery/SKILL.md",
        scope: "team",
      }),
    ).toBe("project");
  });
});

describe("formatProviderSkillDisplayName", () => {
  it("prefers the provider display name", () => {
    expect(
      formatProviderSkillDisplayName({
        name: "review-follow-up",
        displayName: "Review Follow-up",
      }),
    ).toBe("Review Follow-up");
  });

  it("falls back to a title-cased skill name", () => {
    expect(formatProviderSkillDisplayName({ name: "review-follow-up" })).toBe("Review Follow Up");
  });
});

describe("formatProviderSkillInstallSource", () => {
  it("maps repo scope to Project", () => {
    expect(
      formatProviderSkillInstallSource({
        path: "/workspace/.codex/skills/review/SKILL.md",
        scope: "repo",
      }),
    ).toBe("Project");
  });
});
