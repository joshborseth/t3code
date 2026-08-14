# Toolbar and spells

The buttons at the top of a thread are customizable. Built-in actions (Scripts, Open In, Git) can
be reordered or hidden. You can also add **spells**: header buttons that cast a skill in the
current thread.

A skill is still a skill. Type `$` in the composer to pick one. A spell is the toolbar shortcut
that sends that skill as a message.

## Customize the toolbar

Open **Customize toolbar** from the sliders button at the right of the header, from the command
palette, or from **Settings** → **Appearance** → **Toolbar**.

There you can:

- Reorder Scripts, Open In, Git, personal spells, and the project-spells slot
- Show or hide built-in buttons
- Show or hide the terminal drawer and right-panel toggles
- Add or remove spells

## Add a spell

Choose **Add spell**, then pick a skill.

**Personal** skills become spells that appear in every thread. **This project** skills become
spells that appear only while that project is active. You cannot pin a project skill to the global
bar.

Click a spell (or use its keybinding, or pick **Cast …** in the command palette) to start a turn.
If the composer already has text, that draft is sent with the skill. If the current provider does
not have that skill, the button stays in place but is disabled.

Assign a shortcut in **Settings** → **Keybindings**. Each spell is listed as **Cast Spell: …**
(`spell.{id}.cast`).
