import {
  DEFAULT_HEADER_TOOLBAR,
  type ProjectId,
  type ServerProviderSkill,
} from "@t3tools/contracts";
import { withAddedPersonalSpell, withAddedProjectSpell } from "@t3tools/shared/headerToolbar";
import { formatProviderSkillDisplayName } from "@t3tools/shared/providerSkillScope";
import { useAtomValue } from "@effect/atom-react";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { useHandleNewThread } from "~/hooks/useHandleNewThread";
import { usePrimarySettings, useUpdatePrimarySettings } from "~/hooks/useSettings";
import { useProjects } from "~/state/entities";
import { primaryServerProvidersAtom } from "~/state/server";
import { buildSpell, nextSpellId } from "~/spells";
import { AddSpellDialog, takenSkillNamesForToolbar } from "../chat/AddSpellDialog";
import { HeaderToolbarEditor } from "../chat/HeaderToolbarEditor";
import { SettingsSection } from "./settingsLayout";
import { searchableSetting } from "./settingsSearch";

export function ToolbarSettingsSection() {
  const settings = usePrimarySettings();
  const updateSettings = useUpdatePrimarySettings();
  const providers = useAtomValue(primaryServerProvidersAtom);
  const { activeDraftThread, activeThread } = useHandleNewThread();
  const projects = useProjects();
  const hash = useLocation({ select: (location) => location.hash.replace(/^#/, "") });
  const [addSpellOpen, setAddSpellOpen] = useState(false);
  const projectId = activeThread?.projectId ?? activeDraftThread?.projectId ?? null;
  const projectTitleById = useMemo(
    () => new Map<ProjectId, string>(projects.map((project) => [project.id, project.title])),
    [projects],
  );
  const toolbar = settings.headerToolbar ?? DEFAULT_HEADER_TOOLBAR;
  const skills = useMemo(() => {
    const byName = new Map<string, ServerProviderSkill>();
    for (const provider of providers) {
      for (const skill of provider.skills ?? []) {
        if (!byName.has(skill.name)) {
          byName.set(skill.name, skill);
        }
      }
    }
    return [...byName.values()];
  }, [providers]);
  const takenSkillNames = useMemo(
    () => takenSkillNamesForToolbar(toolbar, projectId),
    [projectId, toolbar],
  );

  useEffect(() => {
    if (hash !== "add-spell") return;
    document.getElementById("toolbar")?.scrollIntoView({ block: "start" });
    setAddSpellOpen(true);
  }, [hash]);

  return (
    <SettingsSection {...searchableSetting("toolbar")} className="pt-2">
      <p className="px-3 text-sm text-muted-foreground sm:px-4">
        Reorder header buttons, hide built-ins, and add spells that cast a skill in the current
        thread.
      </p>
      <div className="px-3 sm:px-4">
        <HeaderToolbarEditor
          toolbar={toolbar}
          skills={skills}
          projectId={projectId}
          projectTitleById={projectTitleById}
          onChange={(next) => updateSettings({ headerToolbar: next })}
          onAddSpell={() => setAddSpellOpen(true)}
        />
      </div>
      <AddSpellDialog
        open={addSpellOpen}
        onOpenChange={setAddSpellOpen}
        skills={skills}
        takenSkillNames={takenSkillNames}
        projectAvailable={projectId !== null}
        onChoose={(skill, shelf) => {
          const existingIds = [
            ...toolbar.spells.map((spell) => spell.id),
            ...Object.values(toolbar.projectSpells).flatMap((spells) =>
              spells.map((spell) => spell.id),
            ),
          ];
          const spell = buildSpell(
            nextSpellId(skill.name, existingIds),
            skill.name,
            formatProviderSkillDisplayName(skill),
          );
          const next =
            shelf === "project" && projectId
              ? withAddedProjectSpell(toolbar, projectId, spell)
              : withAddedPersonalSpell(toolbar, spell);
          updateSettings({ headerToolbar: next });
          setAddSpellOpen(false);
        }}
      />
    </SettingsSection>
  );
}
