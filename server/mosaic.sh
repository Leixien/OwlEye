#!/bin/sh
# Grid mosaic for go2rtc's exec pipe source: writes raw H.264 to stdout.
#
# A camera that is down gets an "offline" tile instead of taking the whole
# mosaic with it. ffmpeg is restarted when a camera stalls or comes back;
# go2rtc stamps frames on arrival, so to the TV a restart is a short pause,
# not a new stream. Inputs are go2rtc's own RTSP restreams, so each camera
# keeps a single connection.

CAMS="cam1 cam2"
RTSP=rtsp://127.0.0.1:8554
FONT=/usr/share/fonts/droid/DroidSans.ttf
RECHECK=30 # seconds between retries of a camera that is down

API=http://127.0.0.1:1984/api
PROBE="-analyzeduration 1000000 -probesize 1000000" # read ~1s to start

recv() { curl -s "$API/streams?src=$1" | grep -o '"bytes_recv": *[0-9]*' | head -1 | tr -dc 0-9; }

# A camera is up if go2rtc keeps it connected (preload) and bytes keep coming.
# Preload matters: without it go2rtc drops the camera between our check and
# ffmpeg connecting, and a slow camera (~8s cold start on weak Wi-Fi) never
# makes it into the mosaic. PUT answers only once go2rtc has reached it.
up() {
  curl -s "$API/preload" | grep -q "\"$1\"" ||
    curl -sf -m 15 -X PUT "$API/preload?src=$1&video" >/dev/null || return 1
  a=$(recv "$1")
  sleep 2
  b=$(recv "$1")
  [ "${b:-0}" -gt "${a:-0}" ]
}

pid=
trap 'kill $pid 2>/dev/null; exit 0' TERM INT

while :; do
  # Check all cameras in parallel: a dead one costs up to 15s, not 15s each.
  probes=
  for cam in $CAMS; do
    up "$cam" &
    probes="$probes $cam:$!"
  done
  live=
  for p in $probes; do wait "${p#*:}" && live="$live ${p%%:*}"; done

  set -- # ffmpeg input arguments
  filters= labels= down= n=0
  for cam in $CAMS; do
    case " $live " in
    *" $cam "*)
      # A camera that stalls (-timeout, 5s) or ends (hstack shortest=1) makes
      # ffmpeg exit, so the loop rebuilds with an offline tile.
      set -- "$@" -rtsp_transport tcp -timeout 5000000 $PROBE -i "$RTSP/$cam"
      filters="$filters[$n:v]scale=640:360,setsar=1[v$n];"
      ;;
    *)
      down="$down $cam"
      set -- "$@" -re -f lavfi -i color=c=0x202020:s=640x360:r=25
      filters="$filters[$n:v]drawtext=fontfile=$FONT:text=$cam offline:fontcolor=white:fontsize=32:x=(w-tw)/2:y=(h-th)/2[v$n];"
      ;;
    esac
    labels="$labels[v$n]"
    n=$((n + 1))
  done

  ffmpeg -hide_banner -loglevel error "$@" \
    -filter_complex "${filters}${labels}hstack=inputs=$n:shortest=1[v]" -map "[v]" -an \
    -c:v libx264 -g 50 -profile:v high -level:v 4.1 -preset:v superfast \
    -tune:v zerolatency -pix_fmt yuv420p -f h264 - &
  pid=$!

  t=0
  while kill -0 "$pid" 2>/dev/null; do
    sleep 1
    t=$((t + 1))
    if [ -n "$down" ] && [ $((t % RECHECK)) -eq 0 ]; then
      for cam in $down; do
        if up "$cam"; then
          kill "$pid"
          break
        fi
      done
    fi
  done
  wait "$pid"
done
