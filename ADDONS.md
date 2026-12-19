# Qubecraft data addons

Import JSON / .qcaddon in the world creation or settings screen. Select the addon for that world. See examples/workshop.qcaddon. This is a **data-only** API: there are no scripts, network access, remote URLs, dynamic imports, timers or arbitrary hooks.

- id: lowercase namespace:name, immutable; version: exact X.Y.Z; apiVersion: 1; name: display text.
- dependencies: object mapping addon IDs to exact versions. Missing dependencies and cycles prevent activation.
- permissions: opt-in list: blocks, items, recipes, commands, events.
- blocks: array of {id, name, like}, with a local lowercase id and like set to a native full cube's numeric item ID. The existing opaque texture is inherited; gameplay uses a generic solid cube. Define original textures via a resource pack.
- items: array with {id, name, icon}; icon is optional short text.
- recipes: entries with ingredients and result, each containing [item reference, count] pairs. A reference can be a vanilla number, a local id, or namespace:addon/itemId from a declared dependency.
- commands: {id,message}, available as /namespace:addon/id, displaying local text. No vanilla overrides or mutations via command hooks.
- events: {on,message,block?}. Supported events are world:load and block:change. Optional block is an item reference filter. Callbacks are declarative, local HUD/chat banners with a cooldown.

IDs are deterministic and isolated to 16384–65534. A collision is reported before activation rather than remapping saved blocks. Only one version of each package is activated in a world. A save stores the exact ID, version and content checksum for each required package, not runnable code or bundled content. A missing addon does not regenerate that world. Existing worlds cannot safely delete a referenced addon from settings; start a separate world for a different set.

Host and guests install matching manifests themselves. The relay rejects mismatched required addon lists (including on resume) before admitting a client; /ws protocol still says 1.5 and unmodded rooms have no new compatibility requirement. Checksums detect configuration mismatches; they are not code signatures or an authentication mechanism. The original relay cannot host a modded world without the addon-aware update. Public room passwords and trusted-host policies remain separate from addons.
