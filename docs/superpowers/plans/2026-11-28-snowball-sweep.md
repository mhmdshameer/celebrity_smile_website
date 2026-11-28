# Snowball Sweep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sliding the mouse across a snowy pink button sweeps its snow into a growing ball that rolls off the edge and bursts.

**Architecture:** Pure snow-level and sweep maths live in `snowSweep.ts`, which is unit-tested. `WinterDecorations.tsx` keeps a `levels` array and an optional ball per cap. It feeds pointer moves into the sweep functions and draws the profile, the ball and its fall on the existing canvas.

**Tech Stack:** React 18, TypeScript, canvas 2D, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-28-snowball-sweep-design.md`

## Global Constraints
- The canvas stays `pointer-events: none`. Never call `preventDefault` on pointer events, so buttons keep working.
- `COLUMNS = 24`, regrowth begins `REGROW_DELAY_MS = 800` after the last disturbance, `CAP_GROW_MS = 6000` from empty to full, sweep zone is the button plus `SWEEP_ZONE_ABOVE = 14`px.
- No caps or sweeping in still (reduced-motion) mode, or when `visibleOpacity(el) < 0.5`.

## Review Focus
- Fast mouse that skips columns between two moves: every column between the old and new position must still be swept. Covered by the `sweepColumns` range test.
- Moving right-to-left: the same range must be swept, in reverse order. Covered by the reverse test.
- Pointer moving vertically only: no sweep. The host only sweeps when `dx !== 0`.
- A ball left resting on the button when the page scrolls: it is drawn relative to the button's current rect, so it moves with the button.
- Tapping a button with a ball on it: the ball joins the shower and the cap empties. Checked in the browser.

---

### Task 1: Snow level maths (`snowSweep.ts`)

**Files:**
- Create: `src/components/winter/snowSweep.ts`
- Create: `src/components/winter/snowSweep.test.ts`
- Modify: `src/components/winter/snowCaps.ts`: remove `capFill` and keep `CAP_GROW_MS`; drop `capFill` from `snowCaps.test.ts`.

**Interfaces (produces):**
- `COLUMNS: 24`
- `easeOut(t: number): number`: maps 0 to 0 and 1 to 1, as `1-(1-t)^2`, clamped.
- `growLevels(levels: number[], dtMs: number): void`: adds `dtMs / CAP_GROW_MS` to each level, clamped to 1.
- `columnAt(x: number, width: number): number`: integer from 0 to COLUMNS-1, clamped.
- `sweepColumns(levels: number[], from: number, to: number): number`: zeroes columns between `from` and `to` inclusive (either order) and returns the sum of the removed levels.
- `ballRadius(mass: number, maxRadius: number): number`: equals `min(maxRadius, 2.5 + 2.2 * sqrt(mass))`.

- [ ] **Step 1: Write the tests**
  - `growLevels([0, 0.5, 0.99], 3000)` gives `[0.5, 1, 1]`.
  - `columnAt(-5, 100)` is 0, `columnAt(100, 100)` is 23, `columnAt(50, 100)` is 12.
  - `sweepColumns([1,1,1,1,1], 1, 3)` returns 3 and leaves `[1,0,0,0,1]`.
  - `sweepColumns(levels, 3, 1)` behaves the same in reverse.
  - Sweeping already-empty columns returns 0.
  - `ballRadius(0, 20)` is 2.5. `ballRadius(4, 20)` is about 6.9. `ballRadius(1000, 20)` is 20.
  - `easeOut(0)` is 0, `easeOut(1)` is 1, `easeOut(0.5)` is 0.75.
- [ ] **Step 2: Run `npx vitest run src/components/winter/snowSweep.test.ts`.** Expected: FAIL, the module is missing.
- [ ] **Step 3: Implement the functions above.**
- [ ] **Step 4: Run all tests.** Expected: PASS.

### Task 2: Sweep, roll, fall and draw in `WinterDecorations.tsx`

**Files:** Modify `src/components/winter/WinterDecorations.tsx`.

**Interfaces (consumes):** everything from Task 1, plus `visibleOpacity`.

- **Cap state:** `Cap` becomes `{ bumps: number[COLUMNS]; levels: number[COLUMNS]; touchedAt: number; ball: Ball | null }`, where `Ball = { x: number /* px from rect.left */; mass: number; vx: number; angle: number }`. Falling balls move to a list `drops: { x; y; vx; vy; r; angle; age }` in viewport px.
- **Each frame:**
  - For caps where `now - touchedAt > REGROW_DELAY_MS`, call `growLevels(cap.levels, dt)`.
  - For a rolling ball (no pointer push this frame):
    - Apply `vx *= 0.9`.
    - Move `x += vx`.
    - Sweep the columns it passes.
    - Add `angle += vx / r`.
  - If the ball centre goes past `rect.width + r*0.3` or below `-r*0.3`, move it to `drops` with `vy = 0`.
  - Drops fall with `vy += 0.35`. When `age > 30` frames, they burst into debris, with `round(mass * 3)` pieces capped at 40.
- **Pointer move:** if the pointer lies inside `[rect.left, rect.right]` and `[rect.top - 14, rect.bottom]`, with `dx !== 0` and visible:
  - Create the ball at the previous pointer x if there is none.
  - Set `ball.x = pointerX + sign(dx) * r`.
  - Sweep from the old ball column to the new one and add the result to `mass`.
  - Set `vx = clamp(dx, -12, 12)`, `angle += dx / r`, `touchedAt = now`.
  - Only move the ball when the push is in the direction of travel or the ball sits behind the pointer.
- **Drawing:**
  - The profile path runs through `base - maxH * bumps[i] * easeOut(levels[i])` at each column, smoothed with quadratics.
  - The ball is a white radial-gradient circle with a blue shadow and a rotating grey-blue arc for the rolling cue, centred at `base - r + 1`.
- **Tap:** the shower uses the sum of levels, plus the ball's mass if there is one. The cap's levels are zeroed, the ball is cleared and `touchedAt = now`.
- [ ] **Step 1:** Implement the above.
- [ ] **Step 2:** Run `npx tsc --noEmit -p tsconfig.app.json` and `npx vitest run`. Expected: clean and all passing.
- [ ] **Step 3:** On localhost, slide a synthetic pointer across the Home "Book Appointment" button, then check that its levels empty and a drop/debris appears. Screenshot the ball mid-sweep.
- [ ] **Step 4:** Commit to `feat/real-snow`.
