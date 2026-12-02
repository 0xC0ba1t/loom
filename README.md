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

