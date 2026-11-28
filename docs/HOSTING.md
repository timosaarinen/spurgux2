# Hosting

Research checked: **28 November 2026**. Provider limits can change; verify them again before deploying a server.

## Current decision

The first playable version runs entirely in the browser. Publish `dist/` on a static host. There is no game server to operate, no account database and no multiplayer implementation in this slice.

Use **GitHub Pages** for a direct public-repository workflow, or **Cloudflare static hosting** for the client. Keep the static client independently available if a later online service exhausts its quota. Bun is used for development and builds; players only need a browser.

For a Vite project published under a repository subpath, ensure the configured base and WASM/asset URLs resolve there. Serve WASM as `application/wasm`. Verify the deployed page, not just the development server. See [Vite's deployment guide](https://vite.dev/guide/static-deploy.html).

### Publish this repository with GitHub Pages

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source.
2. Open **Actions → Publish GitHub Pages → Run workflow** and choose `main`.
3. Wait for the build and deploy jobs to succeed. Use the URL returned by the deployment; do not assume publication from a source push alone.

The included workflow installs Node.js 24, Bun 1.4.5, Clang and LLD; runs the native C, WASM and persistence tests; builds `dist/`; and deploys that directory. The separate CI workflow runs checks on pushes to `main` and pull requests. Pages publishing is manual, and the Vite configuration uses a relative asset base. The browser loader can also load WASM from hosts without the preferred MIME type.

## Free options

| Host | Verified free allowance | Consequence for this project |
| --- | --- | --- |
| **Cloudflare static assets / Pages** | Workers Static Assets requests are free and unlimited. Pages Free allows 500 builds/month, 20,000 files and 25 MiB per asset. | Good client hosting. Avoid routing static files through a Worker unnecessarily. [Static billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/). |
| **GitHub Pages** | Public repositories supported on GitHub Free; 1 GB maximum published site, 100 GB/month soft bandwidth limit. | Good starting point for this public project. Static only; rate limits can apply. [Limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). |
| **Cloudflare Workers + Durable Objects** | Workers Free: 100,000 requests/day, 10 ms CPU/request. SQLite-backed Durable Objects are available free, with 100,000 request units/day and 13,000 GB-s/day. | Candidate for event-driven shared rooms. Free quota exhaustion fails operations; limits reset at 00:00 UTC. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/). |
| **Render Free** | 750 instance-hours/workspace/month; WebSocket support. | Conventional Bun-server candidate. Sleeps after 15 minutes without inbound activity; wake-up is about one minute. Filesystem is ephemeral. With no payment method, bandwidth exhaustion suspends free services; with one, additional bandwidth can be billed. [Free service rules](https://render.com/docs/free). |
| **Railway Free** | $1 resource usage/month, no card required. New accounts start with a one-time $5/30-day trial. Free services can use up to 1 vCPU and 0.5 GB RAM. | Easy Bun deployment, but $1 covers RAM, CPU, storage and egress together. Services sleep after 5–10 minutes without outbound traffic and stop when credit is exhausted. [Current Free plan](https://docs.railway.com/pricing/free-plan). |
| **Fly.io** | Free plan announced 23 November 2026 includes $5 usage/month. | The announcement says usage beyond $5 automatically moves to Pay As You Go. This does not fit a strict zero-spend deployment. [Announcement](https://fly.io/changelog/introducing-the-free-plan/). |
| **Deno Deploy** | A free tier is listed. | Do not choose it for this new project: the official site announces shutdown in April 2027. [Official notice](https://docs.deno.com/deploy/). |

## If multiplayer is added

Choose an actual online feature before building a backend. A leaderboard, presence display and shared authoritative world are different tasks. For a shared world, start by evaluating one Cloudflare Durable Object per small room, with the same C/WASM simulation and a narrow TypeScript protocol adapter. A conventional Bun WebSocket server on Render is the simpler fallback if the Worker runtime becomes an obstacle.

Use WebSocket Hibernation when using Durable Objects. An always-awake object per player wastes the free duration budget. Incoming WebSocket messages use a 20:1 request-billing ratio; outgoing messages are not charged as requests. As a planning calculation, 100 players each sending one action per second produce roughly 18,000 request units per hour, before connection upgrades and other requests. A concurrency cap alone does not prove that a free allowance will last. [DO billing details](https://developers.cloudflare.com/durable-objects/platform/pricing/).

Keep messages bounded, validate actions server-side, limit client action rate, cap connections and send state deltas. Test memory, CPU, reconnects and bandwidth before claiming a player capacity. Do not automatically enable paid scaling or move to a paid plan.

No server deployment or capacity claim is part of the first local release.

## Failure behaviour

The following copy was supplied by Timo and is reserved for future online-service failure. Keep the text in the static client; an overloaded or stopped server may be unable to render its own error page.

Finnish:

```text
Sori, ilmaiset serverit ylikuormittui - ja devaaja on PA eikä pysty maksamaan servereistä, että tää skaalais, et vituiks män.
```

English:

```text
Sorry, the free servers have overloaded - and the developer has no money to run paid servers.
```

Distinguish the underlying connection failure in diagnostics. The client can show the supplied message on an explicit capacity response or after a failed/timed-out online connection. Offer a manual retry, avoid retry storms, and keep local single-player play available. Do not show a fictional server outage during normal local play.
