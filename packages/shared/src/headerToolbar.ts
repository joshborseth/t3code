import {
  DEFAULT_HEADER_TOOLBAR,
  DEFAULT_HEADER_TOOLBAR_LAYOUT,
  type HeaderBuiltinId,
  type HeaderChromeId,
  type HeaderLayoutItem,
  type HeaderToolbar,
  type ProjectId,
  type ServerProviderSkill,
  type Spell,
} from "@t3tools/contracts";

import { type ProviderSkillShelf } from "./providerSkillScope.ts";

export type ResolvedSpellAvailability =
  | { readonly status: "ready"; readonly skill: ServerProviderSkill }
  | { readonly status: "disabled"; readonly skill: ServerProviderSkill }
  | { readonly status: "missing" };

export type ResolvedHeaderToolbarItem =
  | { readonly kind: "builtin"; readonly id: HeaderBuiltinId }
  | {
      readonly kind: "spell";
      readonly spell: Spell;
      readonly shelf: ProviderSkillShelf;
      readonly availability: ResolvedSpellAvailability;
    };

export function buildSpellCastPrompt(input: {
  readonly skillName: string;
  readonly draft: string;
}): string {
  const token = `$${input.skillName}`;
  const draft = input.draft.trim();
  if (draft.length === 0) {
    return `${token} `;
  }
  return `${token}\n\n${draft}`;
}

function skillByName(skills: ReadonlyArray<ServerProviderSkill>): Map<string, ServerProviderSkill> {
  const byName = new Map<string, ServerProviderSkill>();
  for (const skill of skills) {
    byName.set(skill.name, skill);
  }
  return byName;
}

function resolveSpellAvailability(
  spell: Spell,
  skillsByName: Map<string, ServerProviderSkill>,
): ResolvedSpellAvailability {
  const skill = skillsByName.get(spell.skillName);
  if (!skill) {
    return { status: "missing" };
  }
  if (!skill.enabled) {
    return { status: "disabled", skill };
  }
  return { status: "ready", skill };
}

function layoutHasPersonalSpell(layout: ReadonlyArray<HeaderLayoutItem>, spellId: string): boolean {
  return layout.some((item) => item.kind === "spell" && item.id === spellId);
}

export function insertPersonalSpellInLayout(
  layout: ReadonlyArray<HeaderLayoutItem>,
  spellId: string,
): HeaderLayoutItem[] {
  if (layoutHasPersonalSpell(layout, spellId)) {
    return [...layout];
  }
  return [{ kind: "spell", id: spellId }, ...layout];
}

export function removePersonalSpellFromLayout(
  layout: ReadonlyArray<HeaderLayoutItem>,
  spellId: string,
): HeaderLayoutItem[] {
  return layout.filter((item) => !(item.kind === "spell" && item.id === spellId));
}

export function resolveHeaderToolbar(input: {
  readonly toolbar: HeaderToolbar;
  readonly projectId: ProjectId | null;
  readonly skills: ReadonlyArray<ServerProviderSkill>;
}): ReadonlyArray<ResolvedHeaderToolbarItem> {
  const hiddenBuiltins = new Set(input.toolbar.hiddenBuiltins);
  const skillsByName = skillByName(input.skills);
  const personalById = new Map(input.toolbar.spells.map((spell) => [spell.id, spell]));
  const projectSpells =
    input.projectId === null ? [] : (input.toolbar.projectSpells[input.projectId] ?? []);
  const seenPersonalIds = new Set<string>();
  const resolved: Array<ResolvedHeaderToolbarItem> = [];

  const pushSpell = (spell: Spell, shelf: ProviderSkillShelf) => {
    resolved.push({
      kind: "spell",
      spell,
      shelf,
      availability: resolveSpellAvailability(spell, skillsByName),
    });
  };

  const layout =
    input.toolbar.layout.length > 0 ? input.toolbar.layout : DEFAULT_HEADER_TOOLBAR_LAYOUT;

  for (const item of layout) {
    if (item.kind === "builtin") {
      if (hiddenBuiltins.has(item.id)) continue;
      resolved.push({ kind: "builtin", id: item.id });
      continue;
    }
    if (item.kind === "spell") {
      const spell = personalById.get(item.id);
      if (!spell) continue;
      seenPersonalIds.add(spell.id);
      pushSpell(spell, "personal");
      continue;
    }
    for (const spell of projectSpells) {
      pushSpell(spell, "project");
    }
  }

  for (const spell of input.toolbar.spells) {
    if (seenPersonalIds.has(spell.id)) continue;
    pushSpell(spell, "personal");
  }

  return resolved;
}

export function isHeaderChromeHidden(toolbar: HeaderToolbar, chromeId: HeaderChromeId): boolean {
  return toolbar.hiddenChrome.includes(chromeId);
}

export function withToggledHiddenBuiltin(
  toolbar: HeaderToolbar,
  builtinId: HeaderBuiltinId,
): HeaderToolbar {
  const hidden = new Set(toolbar.hiddenBuiltins);
  if (hidden.has(builtinId)) {
    hidden.delete(builtinId);
  } else {
    hidden.add(builtinId);
  }
  return { ...toolbar, hiddenBuiltins: [...hidden] };
}

export function withToggledHiddenChrome(
  toolbar: HeaderToolbar,
  chromeId: HeaderChromeId,
): HeaderToolbar {
  const hidden = new Set(toolbar.hiddenChrome);
  if (hidden.has(chromeId)) {
    hidden.delete(chromeId);
  } else {
    hidden.add(chromeId);
  }
  return { ...toolbar, hiddenChrome: [...hidden] };
}

export function withMovedLayoutItem(
  toolbar: HeaderToolbar,
  fromIndex: number,
  toIndex: number,
): HeaderToolbar {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= toolbar.layout.length ||
    toIndex >= toolbar.layout.length
  ) {
    return toolbar;
  }
  const layout = [...toolbar.layout];
  const [moved] = layout.splice(fromIndex, 1);
  if (!moved) return toolbar;
  layout.splice(toIndex, 0, moved);
  return { ...toolbar, layout };
}

export function withAddedPersonalSpell(toolbar: HeaderToolbar, spell: Spell): HeaderToolbar {
  if (
    toolbar.spells.some(
      (existing) => existing.id === spell.id || existing.skillName === spell.skillName,
    )
  ) {
    return toolbar;
  }
  return {
    ...toolbar,
    spells: [...toolbar.spells, spell],
    layout: insertPersonalSpellInLayout(toolbar.layout, spell.id),
  };
}

export function withRemovedPersonalSpell(toolbar: HeaderToolbar, spellId: string): HeaderToolbar {
  return {
    ...toolbar,
    spells: toolbar.spells.filter((spell) => spell.id !== spellId),
    layout: removePersonalSpellFromLayout(toolbar.layout, spellId),
  };
}

export function withAddedProjectSpell(
  toolbar: HeaderToolbar,
  projectId: ProjectId,
  spell: Spell,
): HeaderToolbar {
  const existing = toolbar.projectSpells[projectId] ?? [];
  if (existing.some((entry) => entry.id === spell.id || entry.skillName === spell.skillName)) {
    return toolbar;
  }
  return {
    ...toolbar,
    projectSpells: {
      ...toolbar.projectSpells,
      [projectId]: [...existing, spell],
    },
  };
}

export function withRemovedProjectSpell(
  toolbar: HeaderToolbar,
  projectId: ProjectId,
  spellId: string,
): HeaderToolbar {
  const existing = toolbar.projectSpells[projectId];
  if (!existing) return toolbar;
  const next = existing.filter((spell) => spell.id !== spellId);
  const projectSpells = { ...toolbar.projectSpells };
  if (next.length === 0) {
    delete projectSpells[projectId];
  } else {
    projectSpells[projectId] = next;
  }
  return { ...toolbar, projectSpells };
}

export function emptyHeaderToolbar(): HeaderToolbar {
  return {
    ...DEFAULT_HEADER_TOOLBAR,
    layout: [...DEFAULT_HEADER_TOOLBAR_LAYOUT],
  };
}
