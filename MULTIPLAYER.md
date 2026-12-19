# Qubecraft 1.5: multiplayer setup

The existing browser game is still the game engine. In multiplayer, the browser that opens the world simulates it and saves it. The legacy Node relay coordinates rooms and forwards actions. The standalone variant also stores opt-in world checkpoints, but does not simulate the world. Keep the host tab open. The public static site needs a running relay to make Internet rooms available.

## Play over LAN or Radmin VPN

1. Install Node.js 20+ and npm. In the project directory run: npm ci, then npm start. The default HTTP/WebSocket port is 3000, and the discovery port is UDP 38155.
2. On the host, open **http://localhost:3000/**. Saves are scoped to the browser address. To use a world from Pages, export it from Pages and import it here once. This does not delete the original.
3. Open the world and select **Multiplayer → Direct IP / LAN → Host this world**. Click the host's LAN or Radmin adapter shown above the buttons to copy that address and room invitation. If prompted by the OS, allow the application on trusted private networks only. Do not expose the LAN service directly to the Internet.
4. Friends on the same network or Radmin group open the copied address in a browser. If they have the companion running on their PC, **Find LAN worlds** also lists broadcasts it hears. Some VPNs and Wi-Fi networks filter broadcast; open the IP directly in that case. When just one LAN room is available, a room code is not required for direct IP. Use the invitation if several worlds are open.

The browser version does not try to open an insecure WebSocket from Cloudflare Pages or Telegram. LAN uses the page served by the companion at the host's address; Internet rooms use a secure WebSocket relay.

## Play over the Internet without VPN (including mobile data)

1. Run the same Node server on a public host behind HTTPS with WebSocket upgrades enabled. Set QC_LAN=0 for Internet-only operation, and bind it to a private interface behind the HTTPS proxy (HOST=127.0.0.1 for a proxy on the same machine). Keep /ws forwarded to the service. /health can be used for a readiness check.
2. The default allowed game origins are https://qubecraft.pages.dev and https://jerseydrush.github.io, plus the relay's own origin. Set QC_ORIGINS to a comma-separated list of the exact allowed origins when using others (no paths or trailing slash). Forward the correct Host header for same-origin use.
3. In **Multiplayer → Room code / Relay**, enter the secure relay address, e.g. **wss://relay.example.com/ws**. The host clicks **Host this world** and shares the invite or the address plus room code. Other players need no port forwarding or VPN. The app talks WebSocket end to end through the relay; there is no WebRTC dependency.
4. If you shut down the relay or close the host tab permanently, the network session ends. Only temporary reconnection to the same live room is supported. Worlds stay with hosts, and opening a new room does not expose an old room's sessions.

Room codes are bearer invitations: share them only with people you want in the room. Do not put private builds or world data in a public room. There is no default public relay included or enabled by this repository.

## Self-host a persistent server

Run **npm run start:standalone** for a disk-backed service. **Multiplayer → Custom server** accepts an address, optional room code and key. Server history stores addresses only. A configured seed starts a new world when no local save exists. See [standalone server setup](server/README.md) for CLI/env, backups and WSS recommendations.

## In game

- **TAB** holds the roster on PC. The **Players** button toggles it on touch devices.
- The host can use **/tp Nick** to go to a player, **/tp Nick @s** to bring them over, or **/tp Nick OtherNick**. Guests can use chat; moderation/world-changing commands are host-only.
- The host autosaves the world and server-side player inventories every 45 seconds. Socket loss temporarily freezes guest actions. Rejoining the same live session restores the authoritative inventory instead of replaying clicks.
- A night is skipped when at least half of connected, loaded players are in bed. A disconnect removes the player's vote and recalculates the threshold.
- Stage 1 follows the host's current dimension. Independent dimensions, host migration, permanent Internet player accounts and some advanced workstation interfaces are not part of this implementation.

## Checks

- node --test checks version rejection, initial roster, disconnects during sleep and sequence/ownership behavior at the relay.
- node scripts/check-browser.mjs starts an isolated Chrome profile and a loopback server, checks the empty player list, LAN and relay-code joins, off-hand swap and item conservation across reconnect, double-slab mining, the sleep threshold and reopening a saved world. Set CHROME_PATH if Chrome/Chromium is not at the default path.
