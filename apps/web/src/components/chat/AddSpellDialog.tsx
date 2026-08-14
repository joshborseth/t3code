import type { HeaderToolbar, ProjectId, ServerProviderSkill } from "@t3tools/contracts";
import {
  classifyProviderSkillShelf,
  formatProviderSkillDisplayName,
  formatProviderSkillInstallSource,
  type ProviderSkillShelf,
} from "@t3tools/shared/providerSkillScope";
import { searchProviderSkills } from "~/providerSkillSearch";
import { SparklesIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";

export function AddSpellDialog({
  open,
  onOpenChange,
  skills,
  takenSkillNames,
  projectAvailable,
  onChoose,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skills: ReadonlyArray<ServerProviderSkill>;
  takenSkillNames: ReadonlySet<string>;
  projectAvailable: boolean;
  onChoose: (skill: ServerProviderSkill, shelf: ProviderSkillShelf) => void;
}) {
  const [query, setQuery] = useState("");
  const available = useMemo(
    () => skills.filter((skill) => skill.enabled && !takenSkillNames.has(skill.name)),
    [skills, takenSkillNames],
  );
  const matches = useMemo(() => searchProviderSkills(available, query), [available, query]);
  const personal = matches.filter((skill) => classifyProviderSkillShelf(skill) === "personal");
  const project = matches.filter((skill) => classifyProviderSkillShelf(skill) === "project");

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setQuery("");
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Add spell</DialogTitle>
          <DialogDescription>
            Bind a skill to a header button. Personal spells show in every thread. Project spells
            show only in this project.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-4">
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search skills"
            aria-label="Search skills"
          />
          <SpellPickerGroup
            title="Personal"
            emptyLabel={
              query.trim().length > 0
                ? "No matching personal skills."
                : "No personal skills to add."
            }
            skills={personal}
            onChoose={(skill) => onChoose(skill, "personal")}
          />
          <SpellPickerGroup
            title="This project"
            emptyLabel={
              !projectAvailable
                ? "Open a project to add project spells."
                : query.trim().length > 0
                  ? "No matching project skills."
                  : "No project skills to add."
            }
            skills={projectAvailable ? project : []}
            onChoose={(skill) => onChoose(skill, "project")}
          />
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

function SpellPickerGroup({
  title,
  emptyLabel,
  skills,
  onChoose,
}: {
  title: string;
  emptyLabel: string;
  skills: ReadonlyArray<ServerProviderSkill>;
  onChoose: (skill: ServerProviderSkill) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {skills.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {skills.map((skill) => {
            const source = formatProviderSkillInstallSource(skill);
            return (
              <li key={`${skill.path}:${skill.name}`}>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start gap-2 px-2 py-1.5 text-left"
                  onClick={() => onChoose(skill)}
                >
                  <SparklesIcon className="size-4 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{formatProviderSkillDisplayName(skill)}</span>
                    {skill.shortDescription || skill.description ? (
                      <span className="block truncate text-xs font-normal text-muted-foreground">
                        {skill.shortDescription ?? skill.description}
                      </span>
                    ) : null}
                  </span>
                  {source ? (
                    <span className="shrink-0 text-xs text-muted-foreground">{source}</span>
                  ) : null}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function takenSkillNamesForToolbar(
  toolbar: HeaderToolbar,
  projectId: ProjectId | null,
): Set<string> {
  const names = new Set(toolbar.spells.map((spell) => spell.skillName));
  if (projectId) {
    for (const spell of toolbar.projectSpells[projectId] ?? []) {
      names.add(spell.skillName);
    }
  }
  return names;
}
