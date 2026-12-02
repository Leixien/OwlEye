# Owleye — project info

> **Owleye** — a camera wall for old LG webOS TVs, built for TP-Link Tapo.
> Repo: `leixien/owleye` · webOS app id: `com.leixien.owleye` · Docker images: `owleye-api`

## Branding
- Name is always written **Owleye** (capital O, one word); lowercase `owleye` for repo, packages, CLI.
- Mascot/icon: an owl (designed by the maintainer). Until it exists, use a placeholder and leave a TODO.
- Required webOS assets (per LG "App Resources" docs), in `/tv-app/assets`:
  `icon` 80×80 PNG · `largeIcon` 130×130 PNG · `splashBackground` 1920×1080 PNG.
- README hero: logo + GIF of the TV running.

## What it is
An open-source, self-hosted camera wall for **LG webOS TVs**, built to run on cheap and old sets
(target: 2019 LG with webOS 4.5), not just recent OLEDs. A small server on the LAN pulls the camera
streams; a native webOS app shows them full-screen on an always-on TV, controllable with the remote.

## Goals (in priority order)
1. Works reliably 24/7 on the reference TV below, with no extra hardware (no stick, no box).
2. Setup in minutes: one `docker compose up` on the server + one `.ipk` on the TV.
3. Real open-source traction: clean README with a GIF of the TV running, honest comparison with
   similar projects, easy contribution path.

## Differentiators vs existing projects
Compare honestly and credit them in the README:
- **go2rtc-webos-viewer** and **Horus Eye** — both target newer TVs. owleye focuses on:
  - old / low-end webOS (4.x, ideally 3.x) — Chromium 53-era web engine, weak decoders, 1366×768
  - first-class TP-Link Tapo support (cheap, widespread, RTSP/ONVIF built in) with a guided setup
  - motion events that enlarge the right camera automatically
  - zero-friction setup (single compose file, config wizard in the browser)

## Reference hardware
| Item | Details |
|---|---|
| TV | LG 32LM630BPLA (2019), webOS 4.5, 1366×768, firmware 05.40.97 — auto-updates OFF (keep root possible) |
| Web engine | Chromium 53 → ES2016 syntax natively, **no CSS Grid** (Chrome 57+), no `Object.entries/values` (Chrome 54+) |
| Cameras | 2× TP-Link Tapo C200 (the only cameras in scope) — `rtsp://user:pass@IP:554/stream1` (HD) and `/stream2` (low-res, use this in the grid); credentials = the "Camera Account" created in the Tapo app |
| Server | Always-on Ubuntu Server laptop on the LAN, Docker installed, reachable via Tailscale |

## Stack
### Server (`/server`, Docker)
- **go2rtc** (AlexxIT/go2rtc) — RTSP ingest; serves MSE over WebSocket, MJPEG and JPEG snapshots.
  Can also compose a single mosaic stream if the TV can't decode several videos at once.
- **owleye-api** — Node.js 20 + TypeScript (Fastify). Responsibilities:
  - camera config + layouts (stored in a YAML/JSON file, no database in v1)
  - generates go2rtc config from owleye config
  - event bus (WebSocket to the TV): motion → "focus camera X"
  - small web UI for setup (camera list, layout, test stream)
- `docker-compose.yml` at repo root: `go2rtc` + `owleye-api`, secrets in `.env` (never committed).

### TV app (`/tv-app`, webOS web app)
- TypeScript + **Vite** (8.x, Oxc/Rolldown), build target `chrome53`, single `iife` script (Chromium 53 has
  no ES modules); `scripts/check-chrome53.mjs` verifies `dist/` after every build.
- No heavy framework. Plain TS + small modules (Preact allowed only if it stays under ~15 kB).
- Layout with **flexbox only**. Fixed 1366×768 design, scale up for 1080p/4K sets.
- Playback: MSE via go2rtc WebSocket → fallback MJPEG → fallback snapshot polling.
- Remote control: D-pad focus navigation, OK = full-screen camera, Back = grid.
- Packaging/deploy: `@webos-tools/cli` (`ares-package`, `ares-install`, `ares-launch`, `ares-inspect`).
- Keep-alive: prevent screensaver/sleep where the platform allows; auto-reconnect on stream drop.

### TV setup (documented in `/docs`)
- Developer Mode app (expires, renew via script on the server) **or** root via
  faultmanager-autoroot + Homebrew Channel → no expiry + autostart on boot.

## Repository layout
```
/server          owleye-api (TS) + go2rtc config template
/tv-app          webOS app (Vite + TS), appinfo.json, icons
/docs            setup guides: cameras, TV dev mode, root, troubleshooting
/scripts         dev-mode renewal, packaging, deploy to TV
docker-compose.yml
.env.example
README.md        hero GIF, quick start, comparison table, roadmap
LICENSE          MIT
```

## Milestones
- **M0 — Feasibility spike**: on the real TV, play 1 and then 2 simultaneous go2rtc MSE streams
  (Tapo `stream2`). Record result (works / stutters / fails) in `/docs/compat.md`. Decide grid strategy.
- **M1 — MVP**: compose file, 2 Tapo cameras, 2-up grid, full-screen on OK, auto-reconnect.
- **M2 — Setup UX**: web config UI, generated go2rtc config, `.ipk` release on GitHub.
- **M3 — Events**: Tapo motion (ONVIF events) → auto-focus camera.
- **M4 — More Tapo**: support any number of Tapo cameras and other Tapo models (C210, C310, C320WS…),
  layouts for 1/2/4/6 cameras, community-tested models listed in `docs/compat.md`.
- **M5 — Launch**: README polish, GIF/video, compatibility table, post on r/selfhosted,
  r/homeassistant, r/webos, r/homelab, Show HN.

## Out of scope (v1)
Recording/NVR, cloud relay, accounts/auth beyond LAN, PTZ control, audio.
Cloud-only cameras without local RTSP (Ring, Blink, Blurams…): not supported — the project uses Tapo cameras only.
