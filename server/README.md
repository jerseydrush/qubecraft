# Qubecraft standalone server

The Qubecraft game simulation remains in the host browser. The standalone server never requires a DOM or Telegram, supports the same JSON WebSocket route /ws and protocol version 1.5, and stores complete authoritative world checkpoints submitted by an opted-in host. Keep that browser open to play; this is not a headless world simulator.

From the repository root, install Node.js (20+) with npm, then run:

    npm ci
    node server/standalone.mjs --port 3000 --host 0.0.0.0 --server-name "My Qubecraft"

Options have corresponding environment variables:

| Flag | Environment | Default | Purpose |
| --- | --- | --- | --- |
| --port | PORT | 3000 | TCP port |
| --host | HOST | 0.0.0.0 | Listen interface |
| --max-rooms | MAX_ROOMS | 48 | Active and persisted rooms |
| --max-players-per-room | MAX_PLAYERS_PER_ROOM | 12 | Players, including the host |
| --world-seed | WORLD_SEED | Unset | Suggested seed for a new world; existing saves are unchanged |
| --server-name | SERVER_NAME | Qubecraft | Public name |
| --auth-token | AUTH_TOKEN | None | Optional server-wide room password |
| --data-dir | QC_DATA_DIR | .qubecraft-data | Private, writable state directory |
| --lan | QC_LAN | 1 | Set 0 on an Internet relay to disable UDP discovery and its address endpoint |
| --origins | QC_ORIGINS | Production Pages origins | Additional allowed WebSocket browser origins, comma-separated, no paths |
| --compress | QC_COMPRESS | 0 | Optional gzip for large HTTP assets and bounded WebSocket compression with no context reuse on passwordless servers |

Set AUTH_TOKEN in the environment instead of the command line when possible. Keep the state directory private and back it up; it contains the world and the credentials used for session recovery. Use one server process per state directory. Use SIGINT/SIGTERM or Ctrl+C for a graceful shutdown; an unexpected stop recovers to the last completed transaction and may lose edits since the host's last checkpoint. Snapshot compaction is atomic, and a partial final journal entry is ignored. Opening an existing browser world against a different origin still requires export/import.

LAN clients can use the host's HTTP address. The hosted Pages site or Telegram needs WSS for an Internet server: use a reverse proxy or a tunnel that supports WebSocket upgrades and passes /ws through. Do not send passwords over plain WebSocket on an untrusted network. A single running room can be joined by address; if multiple rooms are available, join by room code.

- GET /info exposes name, protocol version, number of connected players/rooms, password requirement, and suggested seed. No tokens or world payloads are exposed.
- GET /health returns 200 only when storage has loaded and the server is accepting connections.
- node server.mjs is still an in-memory relay/LAN companion. It does not persist worlds.

Disk recovery uses additive 1.5 messages negotiated with disk: true in hello. A persistent welcome may announce restoring: true and include a subsequent room-state packet. The client restores that checkpoint before sending room-ready. The host sends room-save with a complete world plus player inventories; live voxel deltas alone are never durable inventory operations. Older clients can still connect without negotiating disk saves.
