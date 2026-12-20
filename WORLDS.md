# Worlds in Qubecraft 1.5

Select **Worlds** from the main menu. The cards show the mode, difficulty, recorded size/version and last visit. Older saves with no recorded visit display “Unknown”. Use the search field or sort by last visit, name, mode or version.

- **Play** loads the selected save. **World settings** edits gameplay options without regenerating any terrain. The generator, seed and existing Hardcore status are read-only for saved worlds.
- **Rename** changes only the catalogue entry. **Duplicate** writes a separate local slot. **Export** downloads a backup; **Import Backup** creates a separate slot and does not launch a world or overwrite an existing one.
- **Delete** requires an in-game confirmation and removes the local slot. Export a backup first if you may want to restore it.
- **Create New World** opens an independent form. PvP defaults to enabled. Creative mode checks Cheats by default; Survival leaves it off, and Hardcore never enables it. These defaults can be adjusted in the new-world form where allowed and do not rewrite existing worlds. Existing non-Hardcore backups without a cheats flag retain legacy command behavior.
- New standard Overworlds use generator 26 with 192 block layers (Y -64 through 127 inclusive), and a standing ocean surface at Y 63 (the top source block is at Y 62). Caves form a few connected, branching networks with larger chambers, loops, and entrances on dry slopes where available. Existing worlds retain their original generator and limits. Generator 22–24 saves keep the buildable Y 128 layer, and generator 22 also keeps its top ocean block at Y 63. Copying or importing a world preserves its terrain.
- Generator 26 adds a few isolated upper caves and broad, low chambers above roughly Y 10. Existing terrain is not regenerated. Untouched snowy village farms can receive improved lighting to protect the irrigation water without overwriting player edits.
- Resource packs can follow the global stack or use an explicit world order (including an empty/vanilla stack). Add-ons stay tied to their exact manifests. A save with missing required add-ons can be imported, but it cannot be played until those exact add-ons are installed.
- Browser storage is local to the site origin. GitHub Pages, Cloudflare Pages, the LAN server and Telegram can have separate storage; move worlds via backup files.

The Chrome fixture command is `node scripts/check-worlds-browser.mjs`. It uses an isolated profile with an older synthetic save and mocked Telegram insets; it never deletes a player's real world.
