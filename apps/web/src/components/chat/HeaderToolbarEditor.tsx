import {
  ProjectId,
  type HeaderBuiltinId,
  type HeaderChromeId,
  type HeaderLayoutItem,
  type HeaderToolbar,
  type ServerProviderSkill,
  type Spell,
} from "@t3tools/contracts";
import { formatProviderSkillDisplayName } from "@t3tools/shared/providerSkillScope";
import {
  withMovedLayoutItem,
  withRemovedPersonalSpell,
  withRemovedProjectSpell,
  withToggledHiddenBuiltin,
  withToggledHiddenChrome,
} from "@t3tools/shared/headerToolbar";
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { Button } from "../ui/button";
import { Switch } from "../ui/switch";

const BUILTIN_LABELS: Record<HeaderBuiltinId, string> = {
  scripts: "Scripts",
  openIn: "Open In",
  git: "Git",
};

const CHROME_LABELS: Record<HeaderChromeId, string> = {
  terminal: "Terminal drawer",
  rightPanel: "Right panel",
};

function layoutItemKey(item: HeaderLayoutItem, index: number): string {
  if (item.kind === "builtin") return `builtin:${item.id}`;
  if (item.kind === "spell") return `spell:${item.id}`;
  return `projectSpells:${index}`;
}

function spellLabel(spell: Spell, skills: ReadonlyArray<ServerProviderSkill>): string {
  if (spell.label?.trim()) return spell.label.trim();
  const skill = skills.find((candidate) => candidate.name === spell.skillName);
  if (skill) return formatProviderSkillDisplayName(skill);
  return formatProviderSkillDisplayName({ name: spell.skillName });
}

function projectSpellGroups(
  toolbar: HeaderToolbar,
  projectId: ProjectId | null,
): Array<{ projectId: ProjectId; spells: ReadonlyArray<Spell> }> {
  if (projectId) {
    return [{ projectId, spells: toolbar.projectSpells[projectId] ?? [] }];
  }
  return Object.entries(toolbar.projectSpells).map(([id, spells]) => ({
    projectId: ProjectId.make(id),
    spells,
  }));
}

export function HeaderToolbarEditor({
  toolbar,
  skills,
  projectId,
  projectTitleById,
  onChange,
  onAddSpell,
}: {
  toolbar: HeaderToolbar;
  skills: ReadonlyArray<ServerProviderSkill>;
  projectId: ProjectId | null;
  projectTitleById?: ReadonlyMap<ProjectId, string>;
  onChange: (toolbar: HeaderToolbar) => void;
  onAddSpell: () => void;
}) {
  const spellGroups = projectSpellGroups(toolbar, projectId);
  const personalById = new Map(toolbar.spells.map((spell) => [spell.id, spell]));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">Buttons</h3>
          <Button type="button" size="xs" variant="ghost" onClick={onAddSpell}>
            <PlusIcon />
            Add spell
          </Button>
        </div>
        <ul className="flex flex-col gap-1">
          {toolbar.layout.map((item, index) => {
            const canMoveUp = index > 0;
            const canMoveDown = index < toolbar.layout.length - 1;
            let label = "Project spells";
            let hidden = false;
            let onRemove: (() => void) | null = null;
            if (item.kind === "builtin") {
              label = BUILTIN_LABELS[item.id];
              hidden = toolbar.hiddenBuiltins.includes(item.id);
            } else if (item.kind === "spell") {
              const spell = personalById.get(item.id);
              label = spell ? spellLabel(spell, skills) : item.id;
              onRemove = () => onChange(withRemovedPersonalSpell(toolbar, item.id));
            }

            return (
              <li
                key={layoutItemKey(item, index)}
                className="flex items-center gap-1 rounded-md border border-border/60 px-2 py-1"
              >
                <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
                {item.kind === "builtin" ? (
                  <Switch
                    checked={!hidden}
                    aria-label={`Show ${label}`}
                    onCheckedChange={() => onChange(withToggledHiddenBuiltin(toolbar, item.id))}
                  />
                ) : null}
                {onRemove ? (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${label}`}
                    onClick={onRemove}
                  >
                    <Trash2Icon />
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Move ${label} up`}
                  disabled={!canMoveUp}
                  onClick={() => onChange(withMovedLayoutItem(toolbar, index, index - 1))}
                >
                  <ChevronUpIcon />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Move ${label} down`}
                  disabled={!canMoveDown}
                  onClick={() => onChange(withMovedLayoutItem(toolbar, index, index + 1))}
                >
                  <ChevronDownIcon />
                </Button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-xs font-medium text-muted-foreground">
          {projectId ? "This project" : "Project spells"}
        </h3>
        {projectId ? null : (
          <p className="text-sm text-muted-foreground">
            Project spells are added from a thread header. You can remove them here.
          </p>
        )}
        {spellGroups.every((group) => group.spells.length === 0) ? (
          <p className="text-sm text-muted-foreground">No project spells yet.</p>
        ) : (
          spellGroups.map((group) => {
            if (group.spells.length === 0) return null;
            const groupTitle =
              projectId === null
                ? (projectTitleById?.get(group.projectId) ?? group.projectId)
                : null;
            return (
              <div key={group.projectId} className="flex flex-col gap-1">
                {groupTitle ? (
                  <h4 className="text-xs font-medium text-muted-foreground">{groupTitle}</h4>
                ) : null}
                <ul className="flex flex-col gap-1">
                  {group.spells.map((spell) => (
                    <li
                      key={spell.id}
                      className="flex items-center gap-1 rounded-md border border-border/60 px-2 py-1"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm">
                        {spellLabel(spell, skills)}
                      </span>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        aria-label={`Remove ${spellLabel(spell, skills)}`}
                        onClick={() =>
                          onChange(withRemovedProjectSpell(toolbar, group.projectId, spell.id))
                        }
                      >
                        <Trash2Icon />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-xs font-medium text-muted-foreground">Window controls</h3>
        {(Object.keys(CHROME_LABELS) as HeaderChromeId[]).map((chromeId) => (
          <label key={chromeId} className="flex items-center justify-between gap-3 text-sm">
            {CHROME_LABELS[chromeId]}
            <Switch
              checked={!toolbar.hiddenChrome.includes(chromeId)}
              aria-label={`Show ${CHROME_LABELS[chromeId]}`}
              onCheckedChange={() => onChange(withToggledHiddenChrome(toolbar, chromeId))}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
