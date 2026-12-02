<div align="center">

<!-- TODO(owl-logo): replace with the owl logo + a GIF of the TV running -->

# 🦉 Owleye

**A self-hosted camera wall for old LG webOS TVs, built for TP-Link Tapo.**

Turn the dusty 2019 LG in the hallway into an always-on monitor for your cameras.
No cloud, no extra box, no stick: one `docker compose up` and one app on the TV.

[![Status: M1 in progress](https://img.shields.io/badge/status-M1%20in%20progress-orange)](#roadmap)
[![webOS 4.x+](https://img.shields.io/badge/webOS-4.x%2B%20(Chromium%2053)-A50034?logo=lg&logoColor=white)](docs/compat.md)
[![Cameras: Tapo](https://img.shields.io/badge/cameras-TP--Link%20Tapo-4ACBD6)](#requirements)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-buy%20me%20a%20coffee-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/cringejon)

</div>

> [!WARNING]
> **Early days.** The feasibility spike is done: a 2019 LG (webOS 4.5, Chromium 53) plays the
> cameras live, with the grid composed on the server because webOS shows one video at a time.
> It is not ready for daily use yet. Follow the [roadmap](#roadmap) or help by [testing your TV](docs/compat.md).

## Why Owleye?

Most webOS camera viewers target recent TVs. Owleye is built for the **cheap and old** ones:

- 📺 **Old webOS first.** Designed for webOS 4.x and its Chromium 53 engine, weak decoders and
  1366×768 panels. Every build is checked automatically for syntax and CSS that Chromium 53 can't run.
- 📷 **Tapo first.** First-class support for TP-Link Tapo cameras: cheap, widespread, RTSP built in.
- 🎮 **Remote-first.** Everything works with arrows, OK and Back. No Magic Remote pointer needed.
- 🔁 **Recovers on its own.** Streams reconnect with backoff and a stall watchdog, so the wall
  can run 24/7 unattended.
- 🏠 **Local only.** Video never leaves your LAN. No accounts, no port forwarding.
- 🚨 **Motion focus** *(planned)*. When a camera detects motion, the TV enlarges it automatically.

## How it works

```mermaid
flowchart LR
    C1["📷 Tapo C200<br/>stream2"] -- RTSP --> G
    C2["📷 Tapo C200<br/>stream2"] -- RTSP --> G
    subgraph S["🐳 Server on your LAN (docker compose)"]
        G["go2rtc :1984<br/>+ ffmpeg mosaic"]
    end
    G -- "fMP4 over WebSocket (MSE)" --> T["📺 LG webOS TV<br/>Owleye app"]
```

- **Server:** [go2rtc](https://github.com/AlexxIT/go2rtc) pulls the RTSP streams from the cameras
  and serves them as fragmented MP4 over WebSocket. webOS can only show one `<video>` at a time, so
  for the grid go2rtc runs ffmpeg to put the cameras side by side in a single stream. Full screen
  plays the camera's own stream, untouched.
- **TV app:** a tiny webOS web app in TypeScript with no framework, shipped as a single classic
  script that Chromium 53 can run. It feeds the stream to the TV's hardware decoder through
  Media Source Extensions.

## Requirements

| What | Notes |
|---|---|
| LG webOS TV | Reference: LG 32LM630BPLA (2019, webOS 4.5). Others: see [compat.md](docs/compat.md) |
| TP-Link Tapo cameras | Reference: 2× Tapo C200. Create a **Camera Account** in the Tapo app |
| An always-on Linux box | Anything that runs Docker: an old laptop, a mini PC, a NAS |
| LG Developer Mode | Free; lets you install the app. [Guide](docs/tv-developer-mode.md) |

## Quick start

**1. Server**

```bash
git clone https://github.com/leixien/owleye.git && cd owleye
cp .env.example .env          # Tapo Camera Account + camera IPs
docker compose up -d
```

Open `http://<server-ip>:1984` (the go2rtc web UI) and check that `cam1`, `cam2` and `test` play.

**2. TV app**

```bash
npm install -g @webos-tools/cli
cp tv-app/.env.example tv-app/.env    # VITE_GO2RTC_URL=http://<server-ip>:1984
(cd tv-app && npm ci)
scripts/deploy-tv.sh tv               # build → package → install → launch
```

Setting up the TV in Developer Mode for the first time? Follow
[docs/tv-developer-mode.md](docs/tv-developer-mode.md).

**Remote (spike build):** the app starts on the grid. `OK` switches between the grid and one
camera full screen, `←` / `→` switches between `cam1`, `cam2` and the `test` pattern.

## Roadmap

- [x] **M0 — Feasibility spike:** streams play on the real TV; the grid is one server-side mosaic, see [compat.md](docs/compat.md)
- [ ] **M1 — MVP:** 2-up grid, full screen on OK, auto-reconnect, MJPEG/snapshot fallback
- [ ] **M2 — Setup UX:** web config UI, generated go2rtc config, `.ipk` on GitHub Releases
- [ ] **M3 — Events:** Tapo motion (ONVIF) → the TV focuses that camera
- [ ] **M4 — More Tapo:** any number of cameras, C210/C310/C320WS…, 1/2/4/6 layouts
- [ ] **M5 — Launch**

## Similar projects

Owleye builds on the same idea as these projects and owes them a lot. What's different:

| | Owleye | [go2rtc-webos-viewer](https://github.com/DriftEngineer/go2rtc-webos-viewer) | [Horus Eye](https://github.com/mahmoudelwekel/horus-eye) |
|---|---|---|---|
| Tested on | webOS 4.5 (2019, Chromium 53) | LG C4 OLED | webOS 5 (2020, Chromium 68) |
| Cameras | Tapo (guided setup planned) | any go2rtc stream | any RTSP camera/NVR (HEVC transcoding) |
| Server | `docker compose` on Linux | your own go2rtc | go2rtc + ffmpeg, set up for Windows |
| Live tiles | all cameras, as one server-side mosaic stream | focused tile, snapshots for the rest | focused tile, snapshots for the rest |
| Motion events | planned (M3) | — | — |
| Ready to use | not yet | yes | yes, with releases |

If you have a recent TV and want something that works today, try those two first.

## Contributing

Testing on real TVs is the most useful thing right now: old webOS hides bugs that a desktop browser
never shows. If you have an LG TV, run the spike and add a row to [docs/compat.md](docs/compat.md).

For code: `cd tv-app && npm run build && npm test && npm run lint` must pass. The build fails if
`dist/` contains anything Chromium 53 can't run. Commits follow
[Conventional Commits](https://www.conventionalcommits.org/).

## Support

Owleye is free and open source. If it brings an old TV back to life,
you can [buy me a coffee on Ko-fi](https://ko-fi.com/cringejon) ☕

[![Support on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/cringejon)

## Credits

- [go2rtc](https://github.com/AlexxIT/go2rtc) by AlexxIT: the media engine. Owleye's MSE client
  follows the protocol and buffering approach of its `www/video-rtc.js`.
- [go2rtc-webos-viewer](https://github.com/DriftEngineer/go2rtc-webos-viewer) and
  [Horus Eye](https://github.com/mahmoudelwekel/horus-eye): earlier webOS camera viewers.
- [webOS Homebrew](https://www.webosbrew.org/): Homebrew Channel and the rooting tools for LG TVs.

## License

[MIT](LICENSE)
