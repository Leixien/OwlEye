# Compatibility

Results from real hardware. Please add a row when you test a TV or camera.

**Outcome:** `works` (smooth for 5 min) · `stutters` (plays, visible freezes/drops) · `fails` (no picture)

Read the numbers from the on-screen overlay. Latency: point the camera at a phone stopwatch
and compare it with the TV picture, or write `n/a`.

## M0 spike — LG 32LM630BPLA (2026-12-02)

TV: webOS 4.5 (SDK 4.10.0), firmware 05.40.97, Chrome/53.0.2785.34, app viewport 1280×720 ·
Server: go2rtc 1.10.0 · Cameras: 2× Tapo C200 `stream2` = **1280×720 H.264 High@3.1, 25 fps**
(not 640×360, and not configurable).

Measured remotely through `ares-inspect` (Chrome DevTools Protocol), over ~1 minute per row, not
5. "Behind live" is how far playback trails the newest buffered frame, not glass-to-glass latency.
Dropped frames read 0 throughout; the TV's decoded-frame counter over-counts, so playback time
advancing vs wall-clock time is the reliable signal.

| Sources | `<video>` elements | Outcome | Behind live | Notes |
|---|---|---|---|---|
| `cam1` 720p | 1 | works | 0.6–1.8 s | 59.5 s of video in 60 s, no reconnects |
| `cam2` 720p | 1 | stutters | 0.6–1 s | stalls every 15–20 s: camera Wi-Fi link (RTSP `i/o timeout` in go2rtc), not the TV |
| `cam1` + `cam2`, 720p or 360p | 2 | fails | – | the second video stays black although it decodes; see below |
| `mosaic` (cam1 + cam2 → 1280×360) | 1 | works | 0.5–1.3 s | stays live when a camera drops: that tile shows "offline" |

### Grid strategy decision

- [ ] Two `<video>` elements, one MSE stream each
- [x] One mosaic stream composed by go2rtc/ffmpeg on the server (one decoder on the TV, costs server CPU)

Reason: webOS can't show two `<video>` elements at once. LG's FAQ says playing two video tags at
the same time is not supported, and on this TV the second one stays black. The grid is one
`mosaic` stream built by `server/mosaic.sh`; full screen plays the camera's own 720p stream.

Open: server CPU of the mosaic on the reference laptop is not measured yet; one camera's Wi-Fi
link (5–18 s ping, ~0 KB/s) is being fixed with a new repeater.

## Tested TVs

| TV model | webOS | Firmware | Owleye version | Result | Tester |
|---|---|---|---|---|---|
| LG 32LM630BPLA (2019) | 4.5 | 05.40.97 | M0 spike (`main` @ 7445118) | works with the mosaic grid; only one `<video>` visible at a time | maintainer |

## Tested cameras

| Camera | Firmware | Stream | Codec | Result | Tester |
|---|---|---|---|---|---|
| Tapo C200 | – | `stream2` | H.264 High@3.1, 1280×720, 25 fps | works (needs a solid Wi-Fi link) | maintainer |
