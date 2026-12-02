#!/usr/bin/env sh
# Build the TV app, package it and install + launch it on a webOS device.
# Usage: scripts/deploy-tv.sh [device-name]   (default: tv)
# Needs @webos-tools/cli on PATH and a device set up per docs/tv-developer-mode.md.
set -eu

DEVICE="${1:-tv}"
APP_ID=com.leixien.owleye
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/tv-app/build"

cd "$ROOT/tv-app"
[ -f .env ] || { echo "tv-app/.env missing: copy tv-app/.env.example and set VITE_GO2RTC_URL" >&2; exit 1; }
npm run build
rm -rf "$OUT"
ares-package dist -o "$OUT"
ares-install --device "$DEVICE" "$OUT"/*.ipk
ares-launch --device "$DEVICE" "$APP_ID"
