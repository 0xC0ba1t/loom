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

