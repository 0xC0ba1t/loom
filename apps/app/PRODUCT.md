# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Amateurs and everyday people (confirmed by the owner), not design professionals first. They collect inspiration for personal things (a room, an outfit, a trip, an idea) and want somewhere simple to put it together. They use it on Android phones and in a browser or desktop window. Professional creatives are a later audience, not the lead.

## Product Purpose

Loom is a moodboard canvas: an infinite surface where images, notes and text are arranged freely, with an agent that composes a starter board from a prompt. Boards live on the user's account (synced) or on the device (guest). Success is a person going from a vague idea to a board they like, quickly, without learning a tool.

## Positioning

One simple canvas with an honest answer to where your work lives (your account, or this device only), plus an agent that composes a board from semantic pieces so layouts always come out sane.

## Operating Context

One Expo (React Native + React Native Web) codebase ships Android, iOS, web and an Electron desktop shell. The web build and the backend are both hosted on Vercel. Android and desktop run on the user's device. Users can be signed out (guest, local only) or signed in with Clerk (email/password, Google, Apple) with sync.

## Capabilities and Constraints

- Screens: landing, boards list, board canvas, sign-in, account.
- Canvas: pan, pinch and wheel zoom, drag, rotate-aware hit testing, notes, text, images, palette pieces, zoom to fit, persisted camera.
- Agent: composes a board from a prompt; 20 runs per user per 24 h; needs an AI key on the server and a signed-in user.
- Guest mode is first-class; sync conflicts resolve to the server copy.
- Identity: one design language on every target; only touch versus pointer ergonomics adapt. Satoshi is the bundled typeface (a binding existing asset).
- Android, Electron and signed-in flows were never verified by the previous agent.

## Brand Commitments

- Name: Loom. Existing mark is a thread motif; keep the name, the owner is open to replacing the look.
- The owner finds the current copy and tone reads as AI-generated. Copy must be plain, specific and human, not cute marketing lines.

## Evidence on Hand

- 17 bundled artwork pieces in assets/library/ used as the starter library and seed boards.
- No testimonials, user counts, press or pricing exist; none may be invented.

## Product Principles

- Plain over clever: say what the thing does in the fewest ordinary words.
- The canvas is the product; chrome stays out of its way.
- Say where work lives (account or device) wherever it matters, without scare copy.
- One identity across phone, browser and desktop.

## Accessibility & Inclusion

Honour reduced-motion on web. No further product-specific requirement established.
