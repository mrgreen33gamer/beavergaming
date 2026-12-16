# Helicopter scenery must scroll with the world

Repo: D:\beavergaming. Edit only:

- app/games/helicopter/drawing.ts
- app/games/helicopter/index.tsx
- app/games/helicopter/types.ts only if the sim state type lives there

Do not edit sound.ts, public/sw.js, constants.ts, helpers.ts, biomes.ts, or any file outside helicopter.

## Bug

drawBackground stamps cave teeth, dawn shafts, storm ground ellipses, the neon skyline, and the space crescent at fixed canvas coordinates, then returns. drawMountains and the tornado scroll. The world slides through decorations that look glued to the screen. The user said background elements look wrongly placed because the background moves as the game goes.

## Fix

Give those decorations a world x and scroll them. Parallax slower than the near mountains (near is effSpeed * 0.5, far is * 0.2, tornado is * 0.18). Wrap them so a run never runs out of scenery. Keep them in the sky or on the horizon, out of the flight corridor.

Underwater rays already drift with frame. Leave that motion. The volcanic lava band is full-width; a slow scrolling texture or highlight is enough, do not turn it into a hitbox. drawSun may drift very slowly. Do not restyle the tornado. It already scrolls. Storm rain stays weather.

Accumulate scroll on the sim state (same object as tornadoX). Advance it where mountains scroll, using effSpeed, including slow-mo timeScale if the mountain scroll uses it. Reset it in both initial state and resetGame.

Pass the offset into drawBackground. Do not change draw order except to feed that offset.

## Do not change

Gravity, lift, scroll speed, SPEED_RAMP, obstacle hitboxes, laser phase timings, PHASE_BOUNDARIES, neon weights, coin points, music calls, or physics. No new biome.

## Done when

A reader can see cave teeth, dawn shafts, storm dust, neon buildings, and the space crescent use the scroll offset and wrap. tsc is optional. Do not commit.
