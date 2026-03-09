# Feature Spec: Time Garden

## Overview

Add a persistent, animated garden to the Pomodoro app. Each time a user **completes a session**, a tree grows at the bottom of the screen. Over time the user accumulates a small forest, providing a satisfying visual reward for sustained focus.

---

## Requirements

### Core Behavior

| # | Requirement |
|---|-------------|
| 1 | A tree is planted when **any session completes** — work, short break, or long break. |
| 2 | A tree is planted when a session is **skipped** (skip counts as completing that session). |
| 3 | A tree is **not** planted when the timer is **reset**. |
| 4 | A tree is **not** planted when skipping from **idle** (no session was in progress). |
| 5 | Trees **persist across page reloads**. |
| 6 | Previously planted trees appear immediately on load (no animation). |
| 7 | Newly planted trees appear with a **growth animation**. |

### Tree Variety

| # | Requirement |
|---|-------------|
| 8 | At least **3 visually distinct tree types** (e.g. round, conifer, flowering, bush). |
| 9 | Each tree type has **multiple color variants** (≥ 2). |
| 10 | Each planted tree is assigned a **random type, color, and slight size variation**. |
| 11 | Tree type and color are random and independent of session type. |

### Visual Design

| # | Requirement |
|---|-------------|
| 12 | The garden is a **fixed bar at the bottom of the viewport**, spanning full width. |
| 13 | Trees sit on a **ground element** that evokes grass/earth. |
| 14 | The garden is **invisible when empty** — ground and label are hidden until the first tree is planted. |
| 15 | A small label displays the **current tree count** (e.g. "🌱 5 trees"). |
| 16 | Trees are **spread horizontally** with random jitter for a natural, non-grid appearance. |
| 17 | Existing trees have a **subtle idle sway animation**. |
| 18 | The garden adapts to **both dark and light themes**. |
| 19 | The garden does **not block interaction** with underlying app content. |

### Animation

| # | Requirement |
|---|-------------|
| 20 | New trees animate with a **spring-like scale-up from the ground**. |
| 21 | Animation duration ~0.6–1.0s with elastic easing. |
| 22 | Rapid successive plantings should have **slight staggered delays** for visual polish. |

### Persistence & Limits

| # | Requirement |
|---|-------------|
| 23 | Garden state persists in **local storage**. |
| 24 | A maximum of **~30 trees** are visible at any time. Older trees are pruned. |
| 25 | Corrupted or unparseable stored data is handled gracefully (treated as empty). |

### Layout & Responsiveness

| # | Requirement |
|---|-------------|
| 26 | App content must have enough **bottom spacing** that it is not obscured by the garden. |
| 27 | Garden and tree sizes **scale down on mobile viewports**. |

---

## Acceptance Criteria

1. Start a session → Skip → a tree appears at the bottom with growth animation.
2. Repeat 5–10× → garden fills with visually varied trees.
3. Reload the page → all trees are still visible (no animation on reload).
4. Toggle dark ↔ light theme → ground and label adapt.
5. Scroll to bottom of app → Statistics panel is fully visible, not obscured by garden.
6. No console errors at any point.

---

## Out of Scope

- Tree type does not vary by session type (work vs break).
- No "clear garden" button in the UI.
- No per-day reset — trees accumulate indefinitely (capped at render limit).
- No seasonal or time-of-day visual changes.
