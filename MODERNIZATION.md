# Qubecraft 1.5+ modernization

Serve the whole checkout, not only index.html. Browser, Telegram Mini App, legacy LAN relay and standalone server use the same entry point and relative assets. There is no framework or bundling step.

## Code layout

- **index.html / src/styles/**: the screen markup and four style sheets. Inventory layout classes replace :has() chains. Reduced-motion / low quality turn off the expensive HUD styling.
- **src/app/**: Telegram integration, settings, localization, hotkeys, shared input envelopes and startup. The existing game runtime is split into ordered scripts to keep the browser-host bridge, resource packs and numeric IDs stable. Isolated helpers use native ES modules.
- **src/audio/**: synthesizer, foley, music, subtitles and resource-pack audio. The audio graph and random noise start after a trusted input gesture. Foley uses cached source buckets and a bounded cold-start scan.
- **src/world/**: baseline atlas, Worker/cache loader and block, foliage, brew and fluid helpers. On a compatible browser the base tile pixels are prepared off the main thread; the versioned base atlas is reused from IndexedDB. Pack overlays and additional startup art still run on the main thread. Wood-end animation is updated on a slow tick.
- **src/render/**: chunk scheduling, Worker visibility and buffer helpers, particles, visual effects, camera and lighting index. Workers and IndexedDB are optional. No cross-origin isolation is needed.
- **server/**: static HTTP, room relay, protocol validation, LAN discovery and durable storage. The legacy server.mjs entry still serves /ws with version 1.5.

## What changes on a block edit

The voxel, collision and server patch update synchronously. The edit and the affected chunk seams enter the priority mesh queue instead of rebuilding all nearby geometry inline. Light changes that reach farther are coalesced. The scheduler targets roughly 2–4 ms per animation frame and yields between batches; this is not a hard upper bound.

The Worker computes ordinary face visibility from a one-voxel halo and prepares final buffer metadata. Special models, lighting calculations and GPU upload still use the game renderer. While a chunk is being prepared its old mesh remains visible; there is no speculative visual overlay. Worker-disabled clients run the same bounded emitter on the main thread. Particle work is queued separately; raycasts, splash tests and projectile loops reuse intermediates; light/audio searches avoid repeatedly scanning an entire volume.

## Standalone server

Use **npm run start:standalone** for the disk-backed server or **npm start** for the compatible relay/LAN server. See [server setup](server/README.md) and [multiplayer setup](MULTIPLAYER.md). The standalone process stores world checkpoints and room state, but the browser that hosts the room still simulates the game. Use **Multiplayer → Custom server** to enable host checkpoints on a durable endpoint. Internet connections from HTTPS or Telegram require WSS. The optional common-relay preset is configured by the deployment; the repo does not assume a public third-party endpoint.

## Checks and limits

- **node --test** covers room protocol and restart recovery, Worker equivalence and halo boundaries, atlas, spatial caches and quality-profile behavior.
- **npm run test:browser** opens an isolated Chrome profile and tests the actual entry point. QC15_TEST_STANDALONE=1 runs the persistent server flow; QC15_CHECK_EXTRA=1 includes shared chests; QC15_CHECK_TG=1 exercises the Telegram bridge with a mock and Chrome touch emulation.
- **node scripts/check-atlas.mjs**, **node scripts/check-mesh-browser.mjs** and **node scripts/check-audio.mjs** cover the respective live systems.
- Existing world, inventory and resource-pack formats are unchanged. Standard 1.5 WebSocket JSON and LAN invitations still work. Keep a backup before moving local saves to another origin.
- Telegram checks in desktop Chrome are not a replacement for a real iOS/Android WebView test. Older engines can use Canvas/CPU fallbacks, but a device still needs enough WebGL texture/viewport capacity for the game. Quality adaptation does not prevent all slow frames.
