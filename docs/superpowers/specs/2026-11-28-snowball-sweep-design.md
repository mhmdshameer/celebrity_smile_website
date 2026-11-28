# Snowball sweep on snowy buttons — short design

**Why:** a playful winter touch. The snow piled on pink buttons should feel like real snow you can play with, not just a decoration.

**What:** sliding the mouse across a snowy button scoops its snow into a small snowball. The ball grows as it collects snow and rolls ahead of the pointer in the direction of the slide. When it passes the button's end, it tips off, falls, and bursts into a puff. The swept part of the button then slowly builds snow up again. Tapping still knocks all the snow off as a shower, ball included.

## Approaches
- **A. Mouse slides across the top of the button.** You do the sweeping. Feels like real snow and matches the flakes that move away from the mouse. On phones, a finger swipe across the button does it. **Picked by the owner.**
- **B. A tap rolls a ball to the nearest edge.** Simpler and identical everywhere, but you watch it rather than doing it. Not chosen.

## Goals / non-goals
- Goals:
  - Sweeping takes only part of the pile; whatever wasn't swept stays put.
  - The ball's speed comes from your hand: it keeps going a little after you stop, then slows.
  - A ball that stops on the button stays there until it's pushed again or tapped off.
- Non-goals: no new snow on other elements, no sound, no change to the falling flakes.
- Anti-goals:
  - Buttons must keep working exactly as before. Their clicks are never blocked.
  - Nothing runs on hidden buttons. Reduced-motion users keep the still snow with no caps.

## Builder's calls (made by Claude)
- **Snow model:** each pile is stored as a level (0 to 1) at 24 points along the top, combined with its fixed lumpy shape. Each point regrows on its own about 0.8s after it was last disturbed, taking 6s from empty to full.
- **Sweep zone:** the button itself plus 14px above it. Sweeping only happens when the pointer moves sideways.
- **Ball:** its size grows with the snow collected, capped at roughly half the button's height. It shows a rolling highlight so you can see it turning.
- **Falling:** once off the edge, the ball falls under gravity for about half a second, then bursts into the existing snow-debris puff.
- **Phones:** this relies on the browser delivering finger movement over the button. If the browser takes the gesture over for scrolling, nothing happens, which is harmless. It is not checked on a real phone.

## Found while building
- Snow must only leave a button when it's swept or tapped off. Hovering a pink button briefly changes its colour, which made the 1.5s re-check drop the pile. Hovered, pressed or focused buttons now keep their snow, and any other button has to miss two checks in a row before its pile goes.
- A sweep only counts movement that starts and stays over the button, so arriving from elsewhere doesn't scoop everything in one jump.
