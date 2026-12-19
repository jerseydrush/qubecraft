# Qubecraft relay on Cloudflare Workers

This is an optional WSS Internet relay for Qubecraft. It routes protocol 1.5 at /ws using a WebSocket Hibernation Durable Object with a SQLite migration, available on Workers Free. Your Cloudflare Pages site remains the game client. The host's browser simulates and saves the world. This relay preserves temporary room sessions, not world backups; use the standalone Node server for server-side world checkpoints, and the Node LAN mode for LAN discovery.

## Deploy yourself

1. From the repository root run **npx wrangler login** (or use a Cloudflare API token with permission to deploy Workers and their Durable Objects).
2. Adjust **cloudflare/wrangler.jsonc** if you use another Pages/custom domain. List the exact game origins in ALLOWED_ORIGINS, with no path or trailing slash. Use the Worker name you want before deploying.
3. Run **npx wrangler deploy --config cloudflare/wrangler.jsonc**. Use the hostname printed by Wrangler. Use HTTPS **/health** to check the Worker and **/info** to check the Durable Object and room counts.
4. Set the blank meta tag named **qc-official-relay** in index.html to the printed WSS address, e.g. **wss://your-worker-host/ws**, and publish the updated game client to Pages. Then **Multiplayer → Create room** uses that endpoint automatically, and **Copy invite** shares the room. You can also paste the address under **Server settings / LAN** before updating Pages. No VPN or port forwarding is needed. The repo does not include a live relay URL.

Optional password: run **npx wrangler secret put AUTH_TOKEN --config cloudflare/wrangler.jsonc**, then use **Own server** in the client to enter the password. Do not put it in the URL or in tracked config. A host or guest reconnecting to the same temporarily retained room may have to supply the password again if they reopened the browser. Guests always join by code on this relay.

For local development, add http://localhost:3000 (or your actual local origin) to the allowed origins, then run **npx wrangler dev --config cloudflare/wrangler.jsonc** and open the locally served game through HTTP. Production HTTPS/Telegram clients must use WSS. Use unique Worker names for separate environments.

## Operational limits

Keep the Free plan limits in mind. An active game continuously sends movement and object messages, so the Durable Object can hibernate between sessions, not necessarily during play. The relay uses a single object to accept the existing /ws URL before the room code is sent, limits payloads to 8 MiB, caps rooms/players, and expires disconnected sessions after about two minutes. This is meant for a small group, not a public matchmaking service. Traffic can exhaust shared account quotas; no uptime or free-capacity guarantee is implied. See [current Durable Objects pricing and quotas](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [the WebSocket Hibernation API](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).

**Local protocol suite:** node --test test/cloudflare-relay.test.mjs. It uses fake WebSockets and verifies state rehydration, authorization, relay packets and expiration. Wrangler dev can exercise the actual Durable Object runtime before publication.
