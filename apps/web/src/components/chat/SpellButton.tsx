import type { ResolvedKeybindingsConfig } from "@t3tools/contracts";
import { formatProviderSkillDisplayName } from "@t3tools/shared/providerSkillScope";
import type { ResolvedHeaderToolbarItem } from "@t3tools/shared/headerToolbar";
import { SparklesIcon } from "lucide-react";
import { memo } from "react";

import { shortcutLabelForCommand } from "~/keybindings";
import { commandForSpell } from "~/spells";
import { Button } from "../ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";

export function spellButtonLabel(
  item: Extract<ResolvedHeaderToolbarItem, { kind: "spell" }>,
): string {
  if (item.spell.label?.trim()) {
    return item.spell.label.trim();
  }
  if (item.availability.status !== "missing") {
    return formatProviderSkillDisplayName(item.availability.skill);
  }
  return formatProviderSkillDisplayName({ name: item.spell.skillName });
}

export function spellUnavailableReason(
  item: Extract<ResolvedHeaderToolbarItem, { kind: "spell" }>,
  providerLabel: string | null,
): string | null {
  if (item.availability.status === "ready") {
    return null;
  }
  if (item.availability.status === "disabled") {
    return "This skill is disabled";
  }
  if (providerLabel) {
    return `Not available for ${providerLabel}`;
  }
  return "Skill no longer found";
}

export const SpellButton = memo(function SpellButton({
  item,
  keybindings,
  disabled,
  unavailableReason,
  onCast,
}: {
  item: Extract<ResolvedHeaderToolbarItem, { kind: "spell" }>;
  keybindings: ResolvedKeybindingsConfig;
  disabled: boolean;
  unavailableReason: string | null;
  onCast: () => void;
}) {
  const label = spellButtonLabel(item);
  const shortcutLabel = shortcutLabelForCommand(keybindings, commandForSpell(item.spell.id));
  const tooltip = unavailableReason
    ? unavailableReason
    : `Cast ${label}${shortcutLabel ? ` (${shortcutLabel})` : ""}`;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="xs"
            variant="outline"
            className="w-7 px-0 sm:w-6 @3xl/header-actions:w-auto! @3xl/header-actions:px-[calc(--spacing(2)-1px)]"
            aria-label={`Cast ${label}`}
            data-toolbar-control=""
            disabled={disabled}
            onClick={onCast}
          />
        }
      >
        <SparklesIcon />
        <span className="sr-only @3xl/header-actions:not-sr-only @3xl/header-actions:ml-0.5">
          {label}
        </span>
      </TooltipTrigger>
      <TooltipPopup side="top">{tooltip}</TooltipPopup>
    </Tooltip>
  );
});
