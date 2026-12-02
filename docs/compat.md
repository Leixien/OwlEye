# Compatibility

Results from real hardware. Please add a row when you test a TV or camera.

**Outcome:** `works` (smooth for 5 min) · `stutters` (plays, visible freezes/drops) · `fails` (no picture)

Read the numbers from the on-screen overlay. Latency: point the camera at a phone stopwatch
and compare it with the TV picture, or write `n/a`.

## M0 spike — LG 32LM630BPLA

TV: webOS 4.5, firmware 05.40.97, 1366×768 · Server: go2rtc 1.10.0 · Cameras: Tapo C200 `stream2`

| Date | Sources | View | Outcome | Codec (overlay) | Resolution | Frames decoded / dropped after 5 min | Reconnects | Latency | Notes |
|---|---|---|---|---|---|---|---|---|---|
| | `test` | 1 | | | | | | | |
| | `cam1` | 1 | | | | | | | |
| | `cam2` | 1 | | | | | | | |
| | `test` + `test` | 2 | | | | | | | |
| | `cam1` + `cam2` | 2 | | | | | | | |

Also note: did the screensaver or screen-off kick in during the 5 minutes? Any console errors
(`ares-inspect`)?

### Grid strategy decision

_To fill after the spike._

- [ ] Two `<video>` elements, one MSE stream each (current approach)
- [ ] One mosaic stream composed by go2rtc/ffmpeg on the server (one decoder on the TV, costs server CPU)

Reason:

## Tested TVs

| TV model | webOS | Firmware | Owleye version | Result | Tester |
|---|---|---|---|---|---|

## Tested cameras

| Camera | Firmware | Stream | Codec | Result | Tester |
|---|---|---|---|---|---|
