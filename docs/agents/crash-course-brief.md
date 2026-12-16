# Crash Course: stable placed structures, no black flash, visible B-Tokens, better shell

Repo: D:\beavergaming.

You may edit:

- app/games/crash-course/** (not a rewrite)
- app/components/GameShell.tsx
- app/components/EarningsHud.tsx
- app/components/__tests__/GameShell.test.tsx only if a query must change. Prefer not to.

Do not edit helicopter, Header, cardArt, earnRates, grant.ts, or music.

## Placed objects fall

structures.ts builds towers, walls, pyramids. anchorToTerrain lifts them onto the heightfield. Destructible spawns every prop as a dynamic body at density 0.05–0.2. On a slope, or when cuboids spawn flush and interpenetrate, Rapier topples the tower before the car arrives. The user said towers and other placed map objects fall instead of staying placed.

Make placed structures stay put until the car hits them:

- Drift cars (items with drift) keep moving. They are not frozen.
- Everything else starts asleep with gravityScale 0 and rotations locked, so a slope cannot tip a tower during the countdown.
- The first real contact with the player's car enables gravity and rotations so the pile still smashes and scores. A tiny vertical gap (about 0.02) between stacked pieces is good so they do not spawn inside each other and explode when they wake.
- Do not turn the finale into fixed scenery. Smashing is the game. Do not change score weights in scoring.ts.

## Black flash while things move and collide

The user sees a black flash when objects move and collide. Known landmines, verify before editing:

- Car.tsx imports isBelowKillPlane but never sanitizeVec or clampSpeed. A NaN velocity or translation from a Rapier explosion feeds the camera and the canvas goes black. Apply the existing physicsSafety helpers every frame to the car body before the camera reads it. If translation is non-finite, restore the last finite pose and zero the velocity. Do not invent a second safety module.
- Effects.tsx memo exists so score updates do not rebuild EffectComposer. Confirm Scene and Effects are not keyed by score. Do not remount the composer on impacts.
- Viewport's context-loss overlay is a black veil. It must not appear on a normal collision. Leave it for a real webglcontextlost.
- Camera shake must ignore non-finite offsets.

Do not retune nitro, top speed, or the track layout except where a structure's y is required for the settle fix.

## Coins

Crash Course already calls host.reportScore(score.total) on the results phase. earnRates gives it tokensPerPoint 0.007. Do not add a second currency and do not change the rate. The player cannot see B-Tokens: the shell hides them behind a "Details" button and the balance often looks absent.

Show the coin mark and the balance in the toolbar without an extra click. Keep the details panel for rank, today's cap, and session earned. A finished run must still go through reportScore so the existing grant runs once. If you find reportScore is skipped, fix that call. Do not POST a second grant from the game.

## HUD

GameShell renders the controls the user hates: "Details", "Pause", "Sound", and "Full". Restyle that toolbar to the lodge look already on the site (surface, beam edge, 12px radius, min height 44px, full words). The fullscreen button's visible label is "Fullscreen", not "Full".

Keep these accessible names or the tests fail:

- button name /pause/i for pause
- /resume/i for resume
- /fullscreen/i for fullscreen (aria-label is already "Toggle fullscreen")
- "Mute audio" / "Unmute audio" for the sound button

Visible text may be "Sound" and "Muted" as long as the aria-label stays. Pause overlay stays readable. Do not use emoji as the only label.

## Tests

Local node_modules is incomplete (parse5 CJS parser missing), so the full Vitest suite may not load. Run the crash-course node tests if they load: structures, physicsSafety, scoring. If the suite cannot start, say so and do not "fix" it by editing package.json or the lockfile. Do not commit.
