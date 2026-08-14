import type {
  EditorId,
  EnvironmentId,
  HeaderToolbar,
  ProjectId,
  ProjectScript,
  ResolvedKeybindingsConfig,
  ScopedThreadRef,
  ServerProviderSkill,
  T3ProjectFileScript,
} from "@t3tools/contracts";
import {
  withAddedPersonalSpell,
  withAddedProjectSpell,
  type ResolvedHeaderToolbarItem,
} from "@t3tools/shared/headerToolbar";
import { formatProviderSkillDisplayName } from "@t3tools/shared/providerSkillScope";
import { SlidersHorizontalIcon } from "lucide-react";
import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";

import { type DraftId } from "~/composerDraftStore";
import { readLocalApi } from "~/localApi";
import { onOpenAddSpell, onOpenCustomizeToolbar } from "~/spellCastBus";
import { buildSpell, nextSpellId } from "~/spells";
import GitActionsControl from "../GitActionsControl";
import {
  type NewProjectScriptInput,
  type ProjectScriptActionResult,
} from "../ProjectScriptsControl";
import ProjectScriptsControl from "../ProjectScriptsControl";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { cn } from "~/lib/utils";
import { AddSpellDialog, takenSkillNamesForToolbar } from "./AddSpellDialog";
import { HeaderToolbarEditor } from "./HeaderToolbarEditor";
import { OpenInPicker } from "./OpenInPicker";
import { SpellButton, spellUnavailableReason } from "./SpellButton";

export function HeaderToolbarActions({
  className,
  toolbar,
  resolvedItems,
  skills,
  projectId,
  providerLabel,
  canCast,
  keybindings,
  activeProjectScripts,
  fileScripts,
  preferredScriptId,
  showOpenInPicker,
  activeProjectName,
  environmentId,
  availableEditors,
  openInCwd,
  gitCwd,
  activeThreadRef,
  draftId,
  onOpenPullRequest,
  onCastSpell,
  onChangeToolbar,
  onRunProjectScript,
  onAddProjectScript,
  onUpdateProjectScript,
  onDeleteProjectScript,
}: {
  className?: string;
  toolbar: HeaderToolbar;
  resolvedItems: ReadonlyArray<ResolvedHeaderToolbarItem>;
  skills: ReadonlyArray<ServerProviderSkill>;
  projectId: ProjectId | null;
  providerLabel: string | null;
  canCast: boolean;
  keybindings: ResolvedKeybindingsConfig;
  activeProjectScripts: ReadonlyArray<ProjectScript> | undefined;
  fileScripts: ReadonlyArray<T3ProjectFileScript>;
  preferredScriptId: string | null;
  showOpenInPicker: boolean;
  activeProjectName: string | undefined;
  environmentId: EnvironmentId;
  availableEditors: ReadonlyArray<EditorId>;
  openInCwd: string | null;
  gitCwd: string | null;
  activeThreadRef: ScopedThreadRef;
  draftId?: DraftId;
  onOpenPullRequest?: ((number: number) => void) | undefined;
  onCastSpell: (skillName: string) => void;
  onChangeToolbar: (toolbar: HeaderToolbar) => void;
  onRunProjectScript: (script: ProjectScript) => void;
  onAddProjectScript: (input: NewProjectScriptInput) => Promise<ProjectScriptActionResult>;
  onUpdateProjectScript: (
    scriptId: string,
    input: NewProjectScriptInput,
  ) => Promise<ProjectScriptActionResult>;
  onDeleteProjectScript: (scriptId: string) => Promise<ProjectScriptActionResult>;
}) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [addSpellOpen, setAddSpellOpen] = useState(false);
  const takenSkillNames = useMemo(
    () => takenSkillNamesForToolbar(toolbar, projectId),
    [projectId, toolbar],
  );

  useEffect(() => onOpenCustomizeToolbar(() => setCustomizeOpen(true)), []);
  useEffect(
    () =>
      onOpenAddSpell(() => {
        setCustomizeOpen(false);
        setAddSpellOpen(true);
      }),
    [],
  );

  const handleActionsContextMenu = (event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const api = readLocalApi();
    if (!api) return;
    void api.contextMenu
      .show(
        [
          { id: "customize", label: "Customize toolbar" },
          { id: "add-spell", label: "Add spell" },
        ],
        { x: event.clientX, y: event.clientY },
      )
      .then((id) => {
        if (id === "customize") setCustomizeOpen(true);
        if (id === "add-spell") {
          setCustomizeOpen(false);
          setAddSpellOpen(true);
        }
      });
  };

  const addSpell = (skill: ServerProviderSkill, shelf: "personal" | "project") => {
    const existingIds = [
      ...toolbar.spells.map((spell) => spell.id),
      ...Object.values(toolbar.projectSpells).flatMap((spells) => spells.map((spell) => spell.id)),
    ];
    const spell = buildSpell(
      nextSpellId(skill.name, existingIds),
      skill.name,
      formatProviderSkillDisplayName(skill),
    );
    if (shelf === "project" && projectId) {
      onChangeToolbar(withAddedProjectSpell(toolbar, projectId, spell));
    } else {
      onChangeToolbar(withAddedPersonalSpell(toolbar, spell));
    }
    setAddSpellOpen(false);
  };

  return (
    <div
      data-chat-header-actions
      className={cn(className)}
      onContextMenu={handleActionsContextMenu}
    >
      {resolvedItems.map((item) => {
        if (item.kind === "spell") {
          const unavailable = spellUnavailableReason(item, providerLabel);
          return (
            <SpellButton
              key={`spell:${item.shelf}:${item.spell.id}`}
              item={item}
              keybindings={keybindings}
              disabled={!canCast || unavailable !== null}
              unavailableReason={unavailable}
              onCast={() => onCastSpell(item.spell.skillName)}
            />
          );
        }
        if (item.id === "scripts") {
          if (!activeProjectScripts) return null;
          return (
            <ProjectScriptsControl
              key="scripts"
              scripts={activeProjectScripts}
              fileScripts={fileScripts}
              keybindings={keybindings}
              preferredScriptId={preferredScriptId}
              onRunScript={onRunProjectScript}
              onAddScript={onAddProjectScript}
              onUpdateScript={onUpdateProjectScript}
              onDeleteScript={onDeleteProjectScript}
            />
          );
        }
        if (item.id === "openIn") {
          if (!showOpenInPicker) return null;
          return (
            <OpenInPicker
              key="openIn"
              environmentId={environmentId}
              keybindings={keybindings}
              availableEditors={availableEditors}
              openInCwd={openInCwd}
            />
          );
        }
        if (!activeProjectName) return null;
        return (
          <GitActionsControl
            key="git"
            gitCwd={gitCwd}
            activeThreadRef={activeThreadRef}
            onOpenPullRequest={onOpenPullRequest}
            {...(draftId ? { draftId } : {})}
          />
        );
      })}
      <Popover open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <PopoverTrigger
          render={
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label="Customize toolbar"
              data-toolbar-control=""
            />
          }
        >
          <SlidersHorizontalIcon />
        </PopoverTrigger>
        <PopoverPopup align="end" className="w-80" viewportClassName="p-3">
          <HeaderToolbarEditor
            toolbar={toolbar}
            skills={skills}
            projectId={projectId}
            onChange={onChangeToolbar}
            onAddSpell={() => {
              setCustomizeOpen(false);
              setAddSpellOpen(true);
            }}
          />
        </PopoverPopup>
      </Popover>
      <AddSpellDialog
        open={addSpellOpen}
        onOpenChange={setAddSpellOpen}
        skills={skills}
        takenSkillNames={takenSkillNames}
        projectAvailable={projectId !== null}
        onChoose={addSpell}
      />
    </div>
  );
}
