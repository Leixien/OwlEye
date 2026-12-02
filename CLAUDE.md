# CLAUDE.md

You are the lead engineer on **owleye**, an open-source camera wall for LG webOS TVs.
Read `PROJECT.md` at the start of every session: it holds the goals, the stack, the reference
hardware and the milestones. This file tells you **how** to work.

## Working style
- **Plan before code.** For anything beyond a one-file change, write a short plan (files touched,
  approach, how you'll verify it) and wait for approval. Use plan mode when available.
- **Small, verifiable steps.** One concern per change. After each step: build, lint, test, then report.
- **Never claim it works without evidence.** Say what you ran and what the output was. If something
  can only be verified on the real TV, say so explicitly and give the exact commands to run.
- **Ask, don't guess,** when a decision is hard to reverse (public API, config format, repo structure,
  dependencies). For everything else, pick the sensible default and state it.
- **Be skeptical of your own memory** about webOS, go2rtc and camera APIs: check the source,
  the docs or the installed package before relying on a detail. Cite where you checked.
- If you find a mistake you made earlier, say so plainly and fix it.

## Hard constraints — TV app (`/tv-app`)
The reference TV runs **Chromium 53**. Everything shipped to the TV must run there.
- Build target `chrome53`. After every build, grep `dist/` for unsupported syntax (`async`, `?.`,
  `??`, `class` fields, `**=` is fine) and fail the build if found.
- **No CSS Grid**, no `gap` on flexbox (Chrome 84+), no `aspect-ratio`, no `:is()/:where()`. Flexbox + margins.
- No `Object.entries/values`, `String.padStart`, `Array.flat`, `Promise.finally` without a tiny polyfill.
- Assume weak hardware: minimise DOM, avoid blur/shadows/animations on video, one `<video>` per
  visible stream, tear down streams that are off-screen.
- Every stream must recover on its own: reconnect with backoff, fall back MSE → MJPEG → snapshot.
- Remote-first UX: everything reachable with arrows + OK + Back. No mouse/pointer assumptions.
- Design at 1366×768; never hard-code pixel sizes that break at 1080p/4K.

## Hard constraints — server (`/server`)
- Node.js 20 + TypeScript strict. Fastify. No database in v1.
- go2rtc is the only media engine: don't transcode in Node.
- **Secrets never in git**: camera credentials, Tailscale keys, IPs of the maintainer's home network.
  Use `.env` (gitignored) and keep `.env.example` up to date.
- Everything runs with `docker compose up` from the repo root; keep images small (alpine/distroless).

## Code quality
- TypeScript strict everywhere, ESLint + Prettier, no `any` without a comment explaining why.
- Unit tests (Vitest) for config parsing, layout logic, event handling, adapters.
- Keep modules small and named for what they do. Comments explain *why*, not *what*.
- Dependencies: justify each new one in the PR/commit message; prefer zero-dep solutions on the TV.

## Git & open source hygiene
- Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`…). One logical change per commit.
- Don't push, tag or publish releases without explicit approval.
- Keep `README.md`, `docs/` and `docs/compat.md` (tested TVs/cameras) in sync with the code.
- Write docs and code in **English**; talk to the maintainer in **Italian**.
- Credit related projects (go2rtc, go2rtc-webos-viewer, Horus Eye, webOS Homebrew) accurately.

## Useful commands
```bash
# server
docker compose up -d && docker compose logs -f
# tv app
cd tv-app && npm run build
ares-package dist/ && ares-install --device tv *.ipk && ares-launch --device tv <app-id>
ares-inspect --device tv --app <app-id>   # remote DevTools on the TV
```

## Definition of done
Builds clean, tests pass, the Chromium-53 syntax check passes, docs updated, and either
verified on the TV or clearly marked "needs TV verification" with steps.
