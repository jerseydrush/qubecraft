# Worlds in Qubecraft 1.5

Select **Worlds** from the main menu. The cards show the mode, difficulty, recorded size/version and last visit. Older saves with no recorded visit display “Unknown”. Use the search field or sort by last visit, name, mode or version.

- **Play** loads the selected save. **World settings** edits gameplay options without regenerating any terrain. The generator, seed and existing Hardcore status are read-only for saved worlds.
- **Rename** changes only the catalogue entry. **Duplicate** writes a separate local slot. **Export** downloads a backup; **Import Backup** creates a separate slot and does not launch a world or overwrite an existing one.
- **Delete** requires an in-game confirmation and removes the local slot. Export a backup first if you may want to restore it.
- **Create New World** opens an independent form. Cheats are off by default for new worlds. Existing non-Hardcore backups without a cheats flag retain legacy command behavior.
- New standard Overworlds in 1.6.2 have world limits Y -64 through 128 and sea level Y 63. Older saves retain their original generator and vertical limits. Duplicating or importing an older save preserves that behavior; create a new world to use the taller terrain.
- Resource packs can follow the global stack or use an explicit world order (including an empty/vanilla stack). Add-ons stay tied to their exact manifests. A save with missing required add-ons can be imported, but it cannot be played until those exact add-ons are installed.
- Browser storage is local to the site origin. GitHub Pages, Cloudflare Pages, the LAN server and Telegram can have separate storage; move worlds via backup files.

The Chrome fixture command is `node scripts/check-worlds-browser.mjs`. It uses an isolated profile with an older synthetic save and mocked Telegram insets; it never deletes a player's real world.
