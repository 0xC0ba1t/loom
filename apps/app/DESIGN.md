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

