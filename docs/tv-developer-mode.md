# Installing Owleye on the TV (Developer Mode)

Tested commands are for `@webos-tools/cli` 3.2.6. Rooting (no expiry, autostart) will be
documented separately.

## 1. Developer Mode on the TV

From LG's guide (<https://webostv.developer.lge.com/develop/getting-started/developer-mode-app>):

1. Create an account on <https://webostv.developer.lge.com>.
2. On the TV, install **Developer Mode** from the LG Content Store and open it.
3. Sign in with that account, switch **Dev Mode Status** on. The TV reboots.
4. Reopen the app and switch **Key Server** on. Note the 6-character passphrase at the bottom left.

The session expires: the app shows **Remain Session**; press **EXTEND** before it runs out
(the TV must be online). When it expires, apps installed in Developer Mode are removed.

## 2. CLI on your computer

```bash
npm install -g @webos-tools/cli
ares-setup-device -a tv -i "username=prisoner" -i "host=<TV_IP>" -i "port=9922"
ares-novacom --device tv --getkey        # enter the passphrase shown on the TV
ares-device --device tv --system-info    # connection check
```

## 3. Build, install, launch

```bash
cp tv-app/.env.example tv-app/.env       # set VITE_GO2RTC_URL=http://<SERVER_IP>:1984
cd tv-app && npm ci && cd ..
scripts/deploy-tv.sh tv
```

The go2rtc address is baked in at build time: rebuild after changing it.

## 4. Remote DevTools

```bash
ares-inspect --device tv --app com.leixien.owleye --open
```

Without `--open` it prints the URL to open in Chrome on your computer.

## Remote keys (M0 spike build)

| Key | Action |
|---|---|
| OK | toggle one full-screen stream / two side by side |
| ← / → | next source: `cam1`, `cam2`, `test` (single) or `cam1+cam2`, `test+test` (dual) |
