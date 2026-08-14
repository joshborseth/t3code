const SPELL_CAST_EVENT = "t3code:cast-spell";
const CUSTOMIZE_TOOLBAR_EVENT = "t3code:customize-toolbar";
const ADD_SPELL_EVENT = "t3code:add-spell";

export function requestSpellCast(skillName: string): void {
  window.dispatchEvent(new CustomEvent(SPELL_CAST_EVENT, { detail: { skillName } }));
}

export function onSpellCastRequest(listener: (skillName: string) => void): () => void {
  const handler = (event: Event) => {
    const skillName = (event as CustomEvent<{ skillName?: string }>).detail?.skillName?.trim();
    if (!skillName) return;
    listener(skillName);
  };
  window.addEventListener(SPELL_CAST_EVENT, handler);
  return () => window.removeEventListener(SPELL_CAST_EVENT, handler);
}

export function openCustomizeToolbar(): void {
  window.dispatchEvent(new Event(CUSTOMIZE_TOOLBAR_EVENT));
}

export function onOpenCustomizeToolbar(listener: () => void): () => void {
  window.addEventListener(CUSTOMIZE_TOOLBAR_EVENT, listener);
  return () => window.removeEventListener(CUSTOMIZE_TOOLBAR_EVENT, listener);
}

export function openAddSpell(): void {
  window.dispatchEvent(new Event(ADD_SPELL_EVENT));
}

export function onOpenAddSpell(listener: () => void): () => void {
  window.addEventListener(ADD_SPELL_EVENT, listener);
  return () => window.removeEventListener(ADD_SPELL_EVENT, listener);
}
