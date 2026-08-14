import type { ServerProviderSkill } from "@t3tools/contracts";

export type ProviderSkillShelf = "personal" | "project";

function normalizePathSeparators(pathValue: string): string {
  return pathValue.replaceAll("\\", "/");
}

function titleCaseWords(value: string): string {
  const words: string[] = [];
  for (const segment of value.split(/[\s:_-]+/)) {
    if (segment.length === 0) continue;
    words.push(segment.charAt(0).toUpperCase() + segment.slice(1));
  }
  return words.join(" ");
}

export function isPluginBackedProviderSkill(pathValue: string): boolean {
  const normalizedPath = normalizePathSeparators(pathValue);
  return (
    normalizedPath.includes("/.codex/plugins/") || normalizedPath.includes("/.agents/plugins/")
  );
}

/** Home-directory skill installs (`~/.claude/skills`, `~/.codex/skills`, …). */
export function isHomeProviderSkillPath(pathValue: string): boolean {
  const normalizedPath = normalizePathSeparators(pathValue);
  return /(?:^|\/)(?:Users|home)\/[^/]+\/\.(?:claude|codex|agents)\/skills(?:\/|$)/i.test(
    normalizedPath,
  );
}

/**
 * Personal skills may be bound to environment-wide spells. Project skills may
 * only become spells on that project. Unknown / missing scope infers from
 * path (home vs everything else); remaining unknowns are project so a repo
 * skill is never pinned to the global bar.
 */
export function classifyProviderSkillShelf(
  skill: Pick<ServerProviderSkill, "path" | "scope">,
): ProviderSkillShelf {
  if (isPluginBackedProviderSkill(skill.path)) {
    return "personal";
  }

  const normalizedScope = skill.scope?.trim().toLowerCase();
  if (
    normalizedScope === "user" ||
    normalizedScope === "personal" ||
    normalizedScope === "system" ||
    normalizedScope === "admin"
  ) {
    return "personal";
  }
  if (
    normalizedScope === "project" ||
    normalizedScope === "repo" ||
    normalizedScope === "workspace" ||
    normalizedScope === "local"
  ) {
    return "project";
  }

  if (isHomeProviderSkillPath(skill.path)) {
    return "personal";
  }

  return "project";
}

export function formatProviderSkillDisplayName(
  skill: Pick<ServerProviderSkill, "name" | "displayName">,
): string {
  const displayName = skill.displayName?.trim();
  if (displayName) {
    return displayName;
  }
  return titleCaseWords(skill.name);
}

export function formatProviderSkillInstallSource(
  skill: Pick<ServerProviderSkill, "path" | "scope">,
): string | null {
  if (isPluginBackedProviderSkill(skill.path)) {
    return "App";
  }

  const normalizedScope = skill.scope?.trim().toLowerCase();
  if (normalizedScope === "system") {
    return "System";
  }
  if (
    normalizedScope === "project" ||
    normalizedScope === "repo" ||
    normalizedScope === "workspace" ||
    normalizedScope === "local"
  ) {
    return "Project";
  }
  if (normalizedScope === "user" || normalizedScope === "personal") {
    return "Personal";
  }
  if (normalizedScope) {
    return titleCaseWords(normalizedScope);
  }
  if (isHomeProviderSkillPath(skill.path)) {
    return "Personal";
  }

  return null;
}
