# Qubecraft resource packs

Open **Settings → Graphics → Resource pack**. Use **Import pack** for a legacy .qcpack / JSON or ZIP, or **Import folder** where supported. Mobile users can use ZIP if their browser does not have a folder picker. The built-in **Download example** button lists the exact block, item, UI and sound IDs available in your build.

A manifest ZIP or folder contains one manifest.json (or pack.json) at its root or in a single wrapper folder. An example manifest:

~~~json
{
  "format": "qubecraft-resources-2",
  "id": "lavender_demo",
  "name": "Lavender demo",
  "blocks": {
    "stone": { "top": "textures/stone_top.png", "side": "textures/stone_side.png" }
  },
  "items": { "3": "textures/stone_top.png" },
  "audio": { "menu": "sounds/menu.ogg" },
  "lang": { "en": "lang/en.json" }
}
~~~

The locale file may contain, for example, {"ui":{"opts":"Settings"},"items":{"3":"Lavender Stone"}}. For text keys, use the exact original English phrase that the game supports. Locale keys are en, ru, uk and es. Standalone JSON / .qcpack files embed assets as data URLs instead of referencing neighboring files.

- Block keys are built-in numeric IDs or conventional names such as oak_door and carved_pumpkin. Face keys are all, top, bottom, side, front, back, north, south, east and west; front/back follow the block orientation where supported. Existing v1 numeric tile overrides still work. Packs do not change block geometry or provide arbitrary shaders.
- Textures are square PNGs, 8–256 px. Audio accepts WAV, OGG or MP3 where the browser decodes it. Use only assets you made or have rights to distribute.
- Higher enabled packs take precedence. Missing assets fall through the stack, then to the built-in game assets. World settings can inherit the global stack or select a separate set of installed packs. Empty custom selection uses vanilla resources.
- Limits: 8 MiB per pack, 384 files per archive/folder, and up to six installed packs within a 16 MiB total. ZIP supports stored and deflated entries; cannot use encryption, remote URLs, executable contents, or Minecraft's native pack layout. Old .qcpack manifests remain supported.
