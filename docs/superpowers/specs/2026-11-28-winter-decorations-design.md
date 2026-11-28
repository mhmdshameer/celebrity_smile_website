# Winter decorations (live site, seasonal)

Date: 2026-11-28
Status: awaiting owner approval
Branch: `feat/winter-decorations`, cut from `main` (the live site)

## Intent

Give celebritysmile.sa a light seasonal winter touch for this winter, the same way the Ramadan and Eid decorations were added earlier and removed when the season ended. The change is visual only.

## Goals

- Soft, sparse snowflakes drift slowly down the screen on every public page.
- A slim, closable welcome strip sits at the very top. English: "❄ Winter smiles start here". Arabic: "ابتسامة الشتاء تبدأ من هنا". It has a Book button that opens WhatsApp booking.
- A faint frosty glow along the top edge of the screen, behind the menu.
- Everything lives in one place and is switched on with one line in `App.tsx`, so removing it in spring is a single small commit.

## Non-goals

- No colour theme change. The site keeps its pink brand.
- No change to page layouts or content, and no new features.
- Nothing on the admin pages.
- None of this goes into the `redesign` branch.

## Anti-goals

- No Christmas imagery (trees, Santa, ornaments, "Merry Christmas"). This is a clinic in Saudi Arabia, and the theme is the winter season only.
- Snow must never cover text or buttons, block clicks, or make phones slow or hot.
- Nothing that keeps moving for people whose device is set to reduce motion.

## Approaches

1. **Falling snow plus a winter welcome strip.** Chosen. It makes a clear seasonal impression, it's cheap to build, and one component turns it on and off.
2. **A full winter colour theme** (icy blue instead of pink). Rejected: the pink is hard-coded in about 50 places, which makes it costly to apply and undo, and it would hide the brand for months.
3. **Static winter accents, no motion.** Rejected as too quiet for a seasonal moment.

The owner picked approach 1.

## Design

- **`WinterDecorations.tsx`:** a full-screen `<canvas>` with `pointer-events: none`.
  - **Flakes:** about 45 on desktop and about 20 on phones. They are small, mostly white with a faint pink tint, and fall slowly with a gentle sideways drift.
  - **Layering:** the canvas sits above the page content but below the menu, the WhatsApp button and dialogs.
  - **Performance:** it pauses when the tab is hidden.
  - **Reduced motion:** when the device asks for reduced motion, a few still flakes sit faintly at the top instead of falling.
  - **Frost glow:** the same component also renders the soft frosty gradient along the top edge.
- **`WinterBanner.tsx`:** the welcome strip, about 36px tall, in a soft icy gradient with plum text, above the fixed menu.
  - **Closing:** pressing close remembers the choice on that device (`localStorage`), so it doesn't come back on every page.
  - **Layout:** while it's showing, the menu moves down by the strip's height.
  - **Book button:** it reuses the existing WhatsApp booking link and the `trackBookAppointment("winter_banner")` analytics call.
- **Text:** in both languages through `t()`. The layout works right-to-left.
- **Where it's hidden:** both pieces are hidden on `/admin` routes and `/signin`.
- **Switching on:** one `<WinterDecorations />` line in `App.tsx`, next to where the Ramadan component used to be.

## Left to the builder

The exact flake count, sizes, speeds and colours, the strip gradient, and the copy for the strip's Book button ("Book now" / "احجز الآن").

## Release

1. Build on the branch and show it to the owner on localhost.
2. Once the owner approves, merge into `main` and push, which deploys to celebritysmile.sa.
3. In spring, remove it with one commit, on the owner's word.
