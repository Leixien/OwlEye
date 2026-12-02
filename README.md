# Owleye

A self-hosted camera wall for old LG webOS TVs, built for TP-Link Tapo cameras.

<!-- TODO(owl-logo): logo + GIF of the TV running -->

> **Status: M0 — feasibility spike.** Nothing here is ready for daily use yet.
> We are checking whether a 2019 LG (webOS 4.5, Chromium 53) can play one and two
> go2rtc MSE streams at once. Results go in [`docs/compat.md`](docs/compat.md).

## How it works

- **Server** (`docker compose up`): [go2rtc](https://github.com/AlexxIT/go2rtc) pulls the RTSP
  streams from your Tapo cameras and serves them to the TV over WebSocket (MSE).
- **TV app** (`/tv-app`): a tiny webOS web app built for Chromium 53 that plays the streams
  full-screen and is driven with the remote.

## Quick start (spike)

```bash
cp .env.example .env          # fill in your Tapo "Camera Account" and camera IPs
docker compose up -d
# then open http://<server-ip>:1984 (go2rtc web UI) and check that cam1, cam2 and test play
```

Then build and install the TV app: see [`docs/tv-developer-mode.md`](docs/tv-developer-mode.md).

## Credits

- [go2rtc](https://github.com/AlexxIT/go2rtc) by AlexxIT: the media engine. Owleye's MSE client
  follows the protocol and buffering approach of its `www/video-rtc.js`.
- [go2rtc-webos-viewer](https://github.com/DriftEngineer/go2rtc-webos-viewer) and
  [Horus Eye](https://github.com/mahmoudelwekel/horus-eye): earlier webOS camera viewers,
  aimed at newer TVs.
- [webOS Homebrew](https://www.webosbrew.org/): Homebrew Channel and the rooting tools for LG TVs.

## License

[MIT](LICENSE)
