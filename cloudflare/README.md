# Qubecraft relay on Cloudflare

The Pages site serves the game and its same-origin `/ws` endpoint. A [Pages Functions service binding](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings) forwards the WebSocket directly to the existing relay Worker. The Worker runs protocol 1.5 and a WebSocket Hibernation Durable Object with SQLite; the host's browser still simulates and saves the world. To store room checkpoints on disk, use the standalone Node server.

## Set up Cloudflare

1. Deploy the relay Worker from the repository root with `npx wrangler deploy --config cloudflare/wrangler.jsonc`, or use the existing deployed relay Worker. Neither its public URL nor its account subdomain belongs in the repository or game configuration.
2. In **Workers & Pages → your Pages project → Settings → Bindings → Add → Service binding**, set **Variable name** to `QUBECRAFT_RELAY` and select the relay Worker under **Service**. Add a binding for Production, and for Preview only if wanted. A preview can bind to a separate test Worker to avoid sharing production rooms and quotas.
3. Redeploy the **Pages** project after adding the binding. The repository root needs to remain the Pages project root so the `functions/` folder is picked up. If the Pages build output is not the repository root, copy `_routes.json` into the build output. The dashboard drag-and-drop upload does not build Pages Functions.
4. On the Pages site, a HEAD request to `/ws` returns **204** with `X-Qubecraft-Relay: pages` when the binding exists; normal GET returns **426**. `/info` should return protocol **1.5**, and an actual WebSocket request to `wss://<your-pages-domain>/ws` should return **101**. In the game, test **Multiplayer → Create room**, then open the invite in another browser. No VPN or port forwarding is needed.

A missing Pages binding returns **503**. Keep the Worker origin allowlist in `cloudflare/wrangler.jsonc` limited to the exact game origins, without paths or trailing slashes. This also governs cross-origin access; GitHub Pages does not execute these Functions, but players there can enter the public Pages site's `wss://<your-pages-domain>/ws` in **Server settings** if their origin is allowed. LAN and custom server modes are unchanged. HTTPS and Telegram clients require WSS.

Once the Pages endpoint works, the owner can optionally disable the Worker's public endpoint and preview URLs in the Worker project if no direct clients should use them. A service binding does not need the Worker to have a public endpoint. Old direct invitations would stop working, but new Pages invitations use the Pages hostname. Removing a previously published URL from the current build does not remove it from Git history or old deployments.

Optional room key: use `npx wrangler secret put AUTH_TOKEN --config cloudflare/wrangler.jsonc`, then enter it via **Own server** in the client. Do not put it in links or in tracked configuration.

## Cheats and operators in a room

The host can enable **Allow cheats** in the Multiplayer menu (or in the local world's settings). Use `/op <nickname>` to grant a connected guest permission to use game commands, and `/unop <nickname>` to revoke it. Only the host can manage these permissions. Operators act through the host, not directly on the relay. Turning off cheats blocks everyone in the room from using cheat commands. Revoking permission or turning off cheats also resets the guest's temporary command-granted gamemode to the room default. Rights are room-scoped and preserved across authenticated reconnections, not new rooms.

Deploy the updated relay and Pages client together: a previously deployed relay does not forward the new operator-command action.

## Local test

In separate terminals, run:

```sh
npx wrangler dev --config cloudflare/wrangler.jsonc --ip 127.0.0.1 --port 8787
npx wrangler pages dev . --ip 127.0.0.1 --port 8788 --service QUBECRAFT_RELAY=qubecraft-relay
```

If testing another game origin, add its exact origin to the relay Worker's local allowed origins. Open `http://127.0.0.1:8788/`. Run `node --test test/pages-relay.test.mjs` for request-forwarding checks. Set `QC_TEST_PAGES_ORIGIN=http://127.0.0.1:8788` when running the test to exercise real 101 upgrades and room communication through both local services.

## Operational limits

This setup is for small groups. It caps rooms, players and payload size, and expires disconnected relay sessions after about two minutes. Active network traffic can keep Durable Objects awake and consume account quotas; there is no free-capacity or uptime guarantee. See [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) and the [WebSocket Hibernation API](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).
