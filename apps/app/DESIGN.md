---
name: Loom
description: A corkboard for planning rooms, trips and outfits. Pictures in white photo mounts and ruled index cards, pinned to cork inside a dark walnut shell.
colors:
  walnut: "#2A2118"
  walnut-raised: "#382C20"
  walnut-line: "rgba(243, 233, 218, 0.16)"
  light: "#F3E9DA"
  light-muted: "rgba(243, 233, 218, 0.68)"
  cork: "#C8A27A"
  cork-dark: "#8A6540"
  cork-dot: "#B48D63"
  index-card: "#FFFBEA"
  card-rule: "#B9D3E8"
  photo-mount: "#FFFFFF"
  ink: "#241D15"
  ink-soft: "#4A3F33"
  muted: "#6F6250"
  faint: "#8E7F6B"
  ballpoint-blue: "#1F3A8A"
  hairline: "rgba(36, 29, 21, 0.16)"
  hairline-strong: "rgba(36, 29, 21, 0.32)"
  push-pin: "#D2382B"
  push-pin-deep: "#A92A20"
  push-pin-soft: "#F6D9D4"
  success: "#2F6B4A"
  note-butter: "#F6E27A"
  note-blush: "#F3C6C9"
  note-sky: "#BFD8EE"
  note-mint: "#C4E2CC"
  note-lilac: "#D6CCEE"
typography:
  display:
    fontFamily: "Satoshi-Bold, sans-serif"
    fontSize: "46px"
    fontWeight: 700
    lineHeight: "48px"
    letterSpacing: "-1.4px"
  h1:
    fontFamily: "Satoshi-Bold, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.8px"
  h2:
    fontFamily: "Satoshi-Bold, sans-serif"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "-0.4px"
  h3:
    fontFamily: "Satoshi-Bold, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: "23px"
    letterSpacing: "-0.2px"
  body:
    fontFamily: "Satoshi-Regular, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  body-sm:
    fontFamily: "Satoshi-Regular, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: "19px"
  label:
    fontFamily: "Satoshi-Medium, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "17px"
  meta:
    fontFamily: "Satoshi-Medium, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
    fontFeature: "tnum"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  xxxl: "48px"
  huge: "72px"
components:
  button-primary:
    backgroundColor: "{colors.push-pin}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 18px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 18px"
  button-on-dark:
    backgroundColor: "transparent"
    textColor: "{colors.light}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 18px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.push-pin-deep}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 18px"
  field:
    backgroundColor: "{colors.photo-mount}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "11px 12px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sm}"
    height: "26px"
    padding: "0 9px"
  board-card:
    backgroundColor: "{colors.photo-mount}"
    rounded: "{rounded.xs}"
    padding: "10px"
  index-card:
    backgroundColor: "{colors.index-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
  sheet:
    backgroundColor: "{colors.index-card}"
    rounded: "{rounded.lg}"
---

# Design System: Loom

## Overview

**Creative North Star: "The Cork & Index Cards"**

A board is a corkboard. The app is a dark walnut frame around a cork surface; pictures sit in white photo mounts, notes are ruled cream index cards, and everything is held on by push-pins, slightly rotated as if placed by hand. The shell recedes (walnut, warm light text) so the pinned work is the brightest and most colorful thing on screen. Copy is plain sentence case and says where work lives (account or this device).

Density is calm: one primary action per screen, generous cork between pieces, small corners like card stock. Depth comes from real paper-on-cork shadows with offset and blur, never from borders alone. Colour carries state: one push-pin red marks the action, the selection and the pins themselves; everything else is neutral walnut, cork, paper and ink, with the sticky-note pastels reserved for user content.

**Key Characteristics:**
- Walnut shell, cork canvas with a faint dot grain and a darker cork frame
- White photo mounts and ruled cream index cards with a red margin line
- One accent, push-pin red, rare and structural
- Satoshi throughout, ordinary sentence case, tight negative tracking on headings
- Small card-stock corners (2-10px); nothing is a pill
- Layered offset shadows, as paper resting on cork

## Colors

A warm, dark-and-earthy palette: walnut and cork as the room, paper and ink as the work, one red pin as the voice.

### Primary
- **Push-pin Red** (#D2382B): the primary button fill, pin heads, focused field border, selection, the index-card margin line (at 45% alpha) and text selection tint. Deep variant (#A92A20) is the primary button border, danger text and error state; the soft tint (#F6D9D4) is the selected/pressed wash.

### Secondary
- **Ballpoint Blue** (#1F3A8A): handwritten ink on index cards and note text where the canvas writes in blue.

### Neutral
- **Dark Walnut** (#2A2118): the shell, every page background and top bar. Raised walnut (#382C20) lifts panels one step.
- **Parchment Light** (#F3E9DA): text on walnut; muted at 68% alpha for secondary text; walnut hairline at 16% alpha for dividers and on-dark button borders.
- **Cork** (#C8A27A): the canvas and board-preview ground. Cork Dark (#8A6540) is the 8px frame; Cork Dot (#B48D63) is the 14px radial dot grain.
- **Index Card Cream** (#FFFBEA): note cards, sheets, sign-in and account cards. Card Rule Blue (#B9D3E8, 50% alpha) draws the ruled lines.
- **Photo Mount White** (#FFFFFF): picture mounts, board cards, form fields.
- **Ink** (#241D15), **Ink Soft** (#4A3F33), **Muted** (#6F6250), **Faint** (#8E7F6B): the four text tones on paper. Hairlines are ink at 16% and 32% alpha.
- **Sticky pastels** (butter #F6E27A, blush #F3C6C9, sky #BFD8EE, mint #C4E2CC, lilac #D6CCEE): note colours chosen by the user. Success green (#2F6B4A) is the only other state colour.

### Named Rules
**The One Pin Rule.** Push-pin red is the only accent. It marks the single primary action, selection, focus and physical pins; never decoration, never a second accent beside it.

**The Paper Stays On Cork Rule.** Paper colours (cream, white, pastels) appear only on the cork or on cards and sheets; the walnut shell holds outlined controls and light text, not filled paper.

## Typography

**Display / Body / Label Font:** Satoshi (weights Light, Regular, Medium, Bold, Black, Italic, loaded as weight-specific families)
**Wordmark:** Satoshi Black with tracking of -4% of the size.

**Character:** One geometric humanist sans throughout. Bold with tight negative tracking for headings, Regular for reading, Medium for labels and meta so small text holds up on paper and walnut.

### Hierarchy
- **Display** (Bold, 46/48, -1.4): the landing headline only.
- **Headline h1** (Bold, 32/36, -0.8): screen titles.
- **Headline h2** (Bold, 23/28, -0.4): sheet and section titles.
- **Title h3** (Bold, 17/23, -0.2): board names, card titles.
- **Body** (Regular, 15/22): paragraphs and note text.
- **Body small** (Regular, 13.5/19): hints, errors, helper copy.
- **Label** (Medium, 13/17): field labels. Buttons use Bold at 15 (13.5 for small).
- **Meta** (Medium, 12/16, tabular numerals): counts, timestamps, chips.

### Named Rules
**The Sentence Case Rule.** All text is ordinary sentence case, with no uppercase transforms and no tracked-out small labels. Hierarchy comes from size and weight.

## Layout

A walnut page holds a centred column capped at 1180px with 24px side padding. The board list is a grid of 1, 2 or 3 columns (below 680px, from 680px, from 1100px) with 22px padding on phones and 36px from 680px. Sign-in and account are single paper cards capped at 520px and 560px. The board screen switches to a wide layout above 780px width; sheets become a centred 540px panel above 720px and a bottom sheet below. The landing page is the board itself filling the viewport inside the cork frame, with an index-card headline panel (40% wide, max 520px, on wide screens; inset 16px on narrow).

Spacing scale: 4, 8, 12, 16, 24, 32, 48, 72. Index-card content is indented 52px from the left so text clears the red margin line at x=30-34px. Controls are 40, 46 or 52px tall; touch targets for icon buttons are at least 36px with hit slop.

## Elevation & Depth

Hybrid: flat walnut shell, with physical shadows on everything that sits on the cork. Shadows always carry an offset and a blur, as paper resting on cork; there are no zero-offset glows and no borders standing in for depth.

### Shadow Vocabulary
- **Rest** (`0 1px 1px rgba(36,29,21,0.28), 0 2px 4px -1px rgba(36,29,21,0.22)`): small items and chips lifted slightly.
- **Pinned** (`0 2px 2px rgba(36,29,21,0.26), 0 8px 14px -4px rgba(36,29,21,0.30)`): board cards, photo mounts, index cards on cork.
- **Lifted** (`0 4px 6px rgba(20,14,8,0.30), 0 22px 40px -10px rgba(20,14,8,0.50)`): sheets, toasts, items being dragged.
- **Pin** (`2px 4px 4px rgba(20,14,8,0.45)`): the cast shadow of a push-pin head.

### Named Rules
**The Offset Rule.** Every shadow has a downward offset and a blur, tinted dark walnut-brown rather than black. No shadow is a flat offset block or a centred glow.

## Shapes

Card-stock corners: 2px on mounts and board cards, 4px on chips, 6px on buttons and fields, 8px on desktop sheets, 10px on mobile sheet top corners. Nothing is a pill; the only circles are push-pins (18px) and avatars. Pieces on the canvas are rotated by a few degrees. Fields use a 1.5px border that goes red on focus and deep red on error; buttons and chips use 1px borders. Index cards carry horizontal rules (1px, 26px apart) and a vertical red margin line (1.5px).

## Components

### Buttons
- **Shape:** gently squared (6px radius), 1px border, heights 40 / 46 / 52px.
- **Primary:** Push-pin red fill, deep-red border, white Bold label. One per screen.
- **Secondary:** transparent, ink label, 32% ink border, for paper surfaces. **On dark** is the same with parchment label and walnut hairline border for the shell.
- **Quiet / Danger:** quiet is text only in Ink Soft; danger is transparent with a deep-red border and label.
- **Press:** scales to 0.98 over the 120ms fast motion step. Loading swaps the label for a spinner in the label colour.

### Chips
- **Style:** transparent with a 1px hairline border, 4px radius, 26px tall, Meta text with optional 13px icon. Paper variant uses Ink Soft; onDark uses muted parchment.
- **State:** informational labels only, not selectable filters.

### Cards / Containers
- **Board card:** white mount, 2px radius, 10px padding, Pinned shadow, a push-pin at top centre, a cork preview of the board's pieces above name (h3) and meta line.
- **Index card:** cream (#FFFBEA), 2px radius, ruled lines and a red margin line, text indented 52px.
- **Sheet:** index-card surface with the margin line, scrim `rgba(20,14,8,0.62)`.

### Inputs / Fields
- **Style:** white mount fill, 1.5px hairline-strong border, 6px radius, 46px minimum height, Satoshi Regular 16px.
- **Focus:** border becomes push-pin red. **Error:** deep-red border and body-small danger message. Hints use body-small muted. Labels use label in the soft tone, above the field.

### Navigation
- Walnut top bar: wordmark left, small storage label (sync pill) and one red Add button right; the sync pill hides below 560px width. A left list of boards sits beside the canvas on wide screens.

### Cork Canvas (signature)
Cork ground (#C8A27A) with a 14px radial dot grain in #B48D63 and an 8px #8A6540 frame. Pictures sit in white mounts (about 6-7px padding), swatch strips in white mounts, and notes are pastel or cream cards, each rotated slightly and pinned with the Pin component.

## Do's and Don'ts

### Do:
- **Do** use push-pin red (#D2382B) only for the one primary action, selection, focus and pins.
- **Do** give every raised element a shadow with offset and blur from the Pinned or Lifted vocabulary.
- **Do** sit white mounts and cream cards on cork, and outlined controls on walnut.
- **Do** keep corners between 2px and 10px, with 2px for card stock.
- **Do** write in ordinary sentence case and say where work is saved (account or this device).
- **Do** use Satoshi at the documented sizes; headings Bold with negative tracking.

### Don't:
- **Don't** use pills, large radii or fully rounded buttons.
- **Don't** introduce a second accent colour beside the pin red.
- **Don't** use zero-offset glows or hard offset-block shadows.
- **Don't** reintroduce the cream-paper, serif, terracotta editorial look or a marketing-hero template.
- **Don't** set uppercase tracked labels or kickers above headings.
