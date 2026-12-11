## App Boundary (apps/*)

Apps live under `apps/*` as workspace packages, but they are **architecturally external**:
they are products the Hub serves, not part of the Hub. This keeps any app extractable into
its own repository later.

- An app may import **only** `@amber-hub/app-sdk` and the AmberUI design system
  `@amber-hub/ui` (plus its own dependencies) — never `@amber-hub/shared`, `backend/src`,
  `frontend/src`, or `shared/src`. `no-restricted-imports`
  scoped to `apps/**` in `eslint.config.mjs` fails the build if you try.
- Apps reach the Hub only through the documented contracts: `mount`/`unmount`,
  `init(appManager)`/`registerRoute`, `/app-api/{appId}/*`, `/resources/{appId}/*`.
- The Hub must never special-case in-repo apps, and must only ever load app code from app
  storage (`backend/apps-data`), which is **derived build output** — written solely by
  `tools/app-build`'s sync step, never edited by hand or committed.

## UI: AmberUI grows with the product

All UI, in the Hub and in apps, is built from AmberUI (`@amber-hub/ui` in `tools/ui/`, spec
[docs/amberui.md](docs/amberui.md)). If new UI needs a component, variant or style AmberUI
doesn't have yet, **add it to AmberUI** rather than bolting a one-off into the screen or app:
spec it in `docs/amberui.md`, build it in `tools/ui/` with tests, and show it in the gallery
(`tools/ui-gallery/`). Then use it. Do this in its own PR ahead of the screen that needs it,
where practical. The Hub no longer uses Vuetify; don't bring it, or another UI framework, back.

When working on files under `apps/`, see [apps/CLAUDE.md](apps/CLAUDE.md). The developer-facing
guide is [developer.md](developer.md).

## Dev login and screenshots

How to start the Hub locally, sign in, and capture screenshots, e.g. for a PR. For UI changes,
PRs get **before and after** screenshots of the affected pages.

**Leave nothing running.** Stop every server and container you started once you're done
(see [Stop everything](#stop-everything)), so nothing keeps draining the developer's machine.

**This repo is open source.** Never commit `.env` files, keys, tokens or real env values; the
dev login is a fake, local-only account. Before committing a screenshot, look at it: no API
keys, tokens or personal data may be visible (the seed creates no API keys, so keep it that way
when capturing settings pages).

### Start

1. **MongoDB.** If something already answers on `localhost:27017`, use it. Otherwise look for
   an existing MongoDB container: `docker ps -a --format '{{.Names}}\t{{.Image}}\t{{.Status}}' | grep -i mongo`.
   - If one exists but is stopped, you may start it yourself (`docker start <name>`), and you
     must stop it again when you're done.
   - **Never create a MongoDB container** (no `docker run`, no `docker compose up` that creates
     one). If none exists, stop and ask the developer to set one up.

2. **Env files** (once): `cp backend/.env.example backend/.env && cp frontend/.env.example frontend/.env`
   if they don't exist. Never overwrite an existing `.env`.
3. **Apps** (so they show in the navigation drawer): `npm run build`
4. **Dev login:** `npm run seed:dev --workspace backend`. Creates, or resets the password of,
   the user **`dev_user` / `dev-password`** (override with `DEV_USERNAME` / `DEV_PASSWORD`).
   These credentials are public on purpose; the script refuses non-local databases unless
   `ALLOW_DEV_SEED=1`.
5. **Servers**, in the background, logging to files:

   ```sh
   npm run dev:backend  > /tmp/amber-backend.log  2>&1 &
   npm run dev:frontend > /tmp/amber-frontend.log 2>&1 &
   ```

   Backend on `http://localhost:3000`, frontend on `http://localhost:5173`. If something
   already answers on those ports, the developer is running it: reuse it and don't stop it.

### Screenshots

```sh
npm run screenshot --workspace frontend -- --prefix after / /settings /apps/treasury
```

Signs in as the dev user and writes full-page PNGs (2x) to `frontend/screenshots/`
(git-ignored), one per route: `after-dashboard.png`, `after-settings.png`, ...
Options: `--out <dir>`, `--base-url <url>`, `--width`/`--height`, `--no-login` (for `/login`,
`/register`). If Playwright can't find its browser (version mismatch with a preinstalled
Chromium), point it at one with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome`.

**Before/after:** stop the frontend, check out the base branch's frontend in a worktree
(`git worktree add /tmp/amber-base origin/main`, `npm ci` there, copy `frontend/.env`), run
`npm run dev:frontend` from it, capture with `--prefix before`, stop it, start the frontend
from your branch again and capture with `--prefix after`. Same routes both times. Remove the
worktree afterwards (`git worktree remove /tmp/amber-base`).

### Attach screenshots to a PR

GitHub has no API for uploading images to a PR, so commit them and link them, without letting
them land on `main`:

1. Copy the PNGs to `.github/pr-screenshots/<branch-name>/` and commit them on the PR branch.
2. Note the SHA (`git rev-parse HEAD`), then `git rm -r .github/pr-screenshots` and commit again.
   The PR's net diff has no images, but the first commit stays reachable through the PR.
3. Push and embed them in the PR body with SHA-pinned URLs:
   `![after: dashboard](https://raw.githubusercontent.com/afterwork-dev/amber-hub/<sha>/.github/pr-screenshots/<branch-name>/after-dashboard.png)`
   For before/after, use a two-column table.

### Stop everything

Stop only what you started. Run from the checkout (and from a before/after worktree too,
before removing it) — this matches the dev servers, their esbuild helper and the app backend
processes of this checkout only:

```sh
pkill -f "$(git rev-parse --show-toplevel)/(node_modules|backend/src)/"
docker stop <name>   # only if you started it
```

Then check: `curl -s localhost:5173 localhost:3000` should fail to connect, and `docker ps`
should no longer list a MongoDB container you started.
