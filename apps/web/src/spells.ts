import {
  MAX_SPELL_ID_LENGTH,
  SPELL_CAST_COMMAND_PATTERN,
  type KeybindingCommand,
  type Spell,
} from "@t3tools/contracts";
import * as Schema from "effect/Schema";

const isSpellCastCommand = Schema.is(SPELL_CAST_COMMAND_PATTERN);

export function commandForSpell(spellId: string): KeybindingCommand {
  return SPELL_CAST_COMMAND_PATTERN.make(`spell.${spellId}.cast`);
}

export function spellIdFromCommand(command: string): string | null {
  const trimmed = command.trim();
  if (!isSpellCastCommand(trimmed)) {
    return null;
  }
  const [prefix, , suffix] = SPELL_CAST_COMMAND_PATTERN.parts;
  return trimmed.slice(prefix.literal.length, -suffix.literal.length);
}

function normalizeSpellId(value: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (cleaned.length === 0) {
    return "spell";
  }
  if (cleaned.length <= MAX_SPELL_ID_LENGTH) {
    return cleaned;
  }
  return cleaned.slice(0, MAX_SPELL_ID_LENGTH).replace(/-+$/g, "") || "spell";
}

export function nextSpellId(name: string, existingIds: Iterable<string>): string {
  const taken = new Set(Array.from(existingIds));
  const baseId = normalizeSpellId(name);
  if (!taken.has(baseId)) return baseId;

  let suffix = 2;
  while (suffix < 10_000) {
    const candidate = `${baseId}-${suffix}`;
    const safeCandidate =
      candidate.length <= MAX_SPELL_ID_LENGTH
        ? candidate
        : `${baseId.slice(0, Math.max(1, MAX_SPELL_ID_LENGTH - String(suffix).length - 1))}-${suffix}`;
    if (!taken.has(safeCandidate)) {
      return safeCandidate;
    }
    suffix += 1;
  }

  return `${baseId}-${Date.now()}`.slice(0, MAX_SPELL_ID_LENGTH);
}

export function buildSpell(id: string, skillName: string, label?: string): Spell {
  return {
    id,
    skillName,
    ...(label ? { label } : {}),
  };
}
