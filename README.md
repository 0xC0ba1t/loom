# Loom

A moodboard canvas with a point of view. Infinite surface, warm paper palette,
Satoshi throughout, an agent in the corner, and a clear answer to where your
work lives: on your account, or on this device.

The original Inspo web app was a Vite single-page editor. Loom is the same idea
rebuilt as **one Expo app that ships to Android, the desktop and the web**, with
a **Vercel backend** for accounts and sync. "Ideas" is bring-your-own AI provider.

---

## What is in here

```
apps/app        Expo (React Native + React Native Web) — Android, iOS, desktop-web
  src/app/      routes: landing, boards, board/[id], sign-in, account
  src/components/  design system, canvas, sheets, custom icons
  src/core/     config, theme, store, auth, sync API, seed boards, ideas (BYO AI) client
desktop/        Electron shell around the exported web build
api/            Vercel functions (health, boards)
server/         backend helpers: Clerk verification, Postgres
vercel.json     one Vercel project: API + exported web app
```

One codebase, four surfaces:

| Target      | How                                     | Command              |
| ----------- | --------------------------------------- | -------------------- |
| Web         | Expo web export (single-page)           | `bun run web`        |
| Android     | Expo / React Native                     | `bun run android`    |
| iOS         | Expo / React Native (needs a Mac)       | `cd apps/app && bun run ios` |
| Desktop     | Electron serving the exported web build | `bun run desktop`    |

---

## Run it

```sh
bun install
bun run api            # local API on http://localhost:3001 (same handlers Vercel runs)
bun run web            # web app on http://localhost:8081
bun run dev            # Expo dev server for a phone (scan the QR code)
bun run android        # Android emulator or a USB-connected phone
bun run typecheck      # app + backend
```

Put `EXPO_PUBLIC_API_ORIGIN=http://localhost:3001` in `apps/app/.env` first (see `apps/app/.env.example`).

Desktop (Electron):

```sh
cd desktop && bun install && cd ..     # once; downloads Electron
bun run build:web                      # export the web app (bake in EXPO_PUBLIC_API_ORIGIN)
bun run desktop                        # or: LOOM_WEB_URL=http://localhost:8081 bun run desktop
bun run desktop:pack                   # installers via electron-builder
```

The desktop shell serves the static export over loopback, so client routes and hashed assets
behave exactly like the web. It is not part of the workspace install.

### Android app without installing anything (GitHub Actions)

`.github/workflows/android.yml` builds the Android app on GitHub's servers. Push the repo, open
**Actions -> Android APK -> Run workflow**, choose `standalone` (works by itself) or `development`
(dev client, needs `bunx expo start --dev-client` on your PC), wait for it to finish, then download the
artifact, unzip it and install the `.apk` on the phone. The public settings (API address, Clerk
publishable key) are read from `apps/app/eas.json`. For Google sign-in add the redirect URL
`loom://sso-callback` and the package `app.loom.moodboards` in Clerk's Native applications page.

### Testing on a phone

- **Expo Go / dev build:** run `bun run dev`, scan the QR code. Set `EXPO_PUBLIC_API_ORIGIN` to
  `http://<computer-LAN-ip>:3001` (not `localhost`, which means the phone itself). If Expo Go does not
  yet support this SDK, make a development build: `cd apps/app && bunx expo run:android`.
- **Without a server:** leave `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` unset. The app runs as a guest with
  boards saved on the device; only sign-in, sync and "Ideas" need the API.

---

## Configuration (one domain constant)

The backend origin is declared **once**, in
[`apps/app/src/core/config.ts`](apps/app/src/core/config.ts), and read from
`EXPO_PUBLIC_API_ORIGIN`. On the web build served by Vercel it defaults to the page's own origin;
native and desktop builds must set it. Every request is built from it:

```ts
export const API_ORIGIN = process.env.EXPO_PUBLIC_API_ORIGIN?.trim() || '…'
export const API = `${API_ORIGIN}/api`
export const ENDPOINTS = { boards: `${API}/boards`, … }
```

Nothing else hardcodes a hostname. To move backends, change the environment
variable and rebuild.

`apps/app/.env.example`:

```sh
EXPO_PUBLIC_API_ORIGIN=https://your-loom-backend.vercel.app
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
```

Without a Clerk key the app runs in **guest mode only** and says so in the UI;
boards, canvas, sheets and the landing site all work.

---

## Accounts, sync and guest sessions

- **Guest** — boards are written to async storage (localStorage on web, native
  storage on device), scoped to `guest`. Nothing is uploaded. No sync, no ideas.
- **Signed in** — boards are scoped to the Clerk user id, pulled from the
  backend on start, and pushed ~900 ms after edits settle. Each board carries a
  revision; a stale write returns `409` and the client adopts the server copy.
- Signing out drops the local copy of synced boards; they stay in the account.

The store (and its sync effects) lives in
[`apps/app/src/core/store.tsx`](apps/app/src/core/store.tsx). Camera moves never
dirty a board, so panning does not cause sync traffic.

### Clerk setup

1. Create an application at [dashboard.clerk.com](https://dashboard.clerk.com) (a development instance is fine).
2. Enable Email/password and Google (Apple too, if you target iOS). In development Clerk uses its own shared Google credentials, so Google works without extra setup.
3. Add `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` to `apps/app/.env`.
4. Add `CLERK_SECRET_KEY` to the Vercel project (never to the app) and to `.env` for `bun run api`.
5. **Web:** add your web origin (for example `http://localhost:8081` and your Vercel URL) under Paths / allowed redirect URLs. Google sign-in returns to `/sso-callback`.
6. **Android and iOS:** in Clerk's *Native applications* page, switch on the Native API, add the Android package and the redirect URL `loom://sso-callback`. Google sign-in uses the system browser and returns through that link, so it needs a development build (`bunx expo run:android`), not Expo Go.
7. **Desktop (Electron):** email and password only. Google refuses to sign people in from inside an embedded window, so the button is replaced by a note. Sign in with Google in the web app or on your phone and the same account works here. The desktop app uses the fixed address `http://127.0.0.1:47321`, so add that to Clerk's allowed origins too.
8. Clerk development instances ask new devices for an email code. Loom handles that step.

Native sessions are cached with `expo-secure-store` (Keychain / Keystore); web
sessions use Clerk's cookie. Sign-in supports password, email-code
verification on sign-up, and Google/Apple OAuth.

---

## Backend (Vercel)

```
api/health.ts        GET  configuration + liveness
api/boards/index.ts  GET  list boards for the verified user
api/boards/[id].ts   PUT  upsert with baseRev conflict check
                     DEL  delete
server/dev.ts        local server for all of the above (bun run api)
```

- **Auth**: `@clerk/backend` `verifyToken` on the Authorization header. The user
  id comes from the verified token, never from the request body.
- **Data**: Postgres over HTTP (`@neondatabase/serverless`). Boards are stored
  as JSONB with an integer revision, scoped by `user_id`.
- **Ideas (AI)**: bring your own provider. The app calls the provider you choose directly from
  the device with the key you paste (OpenAI, Anthropic, Gemini, OpenRouter, Groq, Ollama or any
  OpenAI-compatible URL). The key is stored on the device (Android keystore / browser storage) and
  never reaches Loom's server. Some providers block calls made from a web page (CORS); the Android
  and desktop apps are not affected.

Environment variables for the Vercel project (see `.env.example`):

```
CLERK_SECRET_KEY
DATABASE_URL
```

Then create the tables once:

```sh
psql "$DATABASE_URL" -f server/schema.sql
```

Deploy: import the repo into Vercel. `vercel.json` builds the Expo web export
into `apps/app/dist` and serves it, with `/api/*` handled by the functions and a
SPA rewrite for everything else. Point `EXPO_PUBLIC_API_ORIGIN` at that
deployment, and set the same `EXPO_PUBLIC_*` values in the Vercel build
environment.

---

## Design

A corkboard. Dark walnut shell, a cork canvas, white photo mounts, ruled index cards
written in ballpoint blue, and one push-pin red for the main action and selection.
Tokens are in `apps/app/src/core/theme.ts`; the product and design context is in
`apps/app/PRODUCT.md` (and `DESIGN.md` once documented).

- **Type**: Satoshi at every level, bundled for native through `expo-font` and loaded from
  `/fonts/*.woff2` on web. Ordinary sentence case, plain copy.
- **Icons**: a custom set in `src/components/Icon.tsx` drawn on a 24px grid.
- **Motion**: presses scale slightly; sheets slide up. Reduced motion is honoured on web.
- **Canvas**: a 9000-unit world with an origin offset, so items stay inside real view bounds on
  Android. Pan, pinch, wheel zoom, hit-testing that respects rotation, draft positions during
  drags, and camera persistence on gesture end.

---

## Fonts

Satoshi is © Indian Type Foundry, distributed by
[Fontshare](https://www.fontshare.com/fonts/satoshi) under the ITF Free Font
License — free for personal and commercial use. Keep the license with the
project if you redistribute the app.
