# Helicopter stages, fair Neon City, audible rotor

Repo: `D:\beavergaming`. Edit only files under `app/games/helicopter/`. Do not commit, push, or start a dev server. Do not run vitest.

Gameplay rules that stay: one button, hold to rise. Biome score gates stay (cave 0, dawn 250, ocean 600, storm 1100, volcano 1800, neon 2800, space 4000). Tornado, rain, and lightning are not hitboxes. Coin score value stays `COIN_POINTS` (10). Do not change gravity, lift, scroll speed, or the speed ramp.

## Sound — `sound.ts`

`initAudio` currently returns when `ctx` already exists and never resumes a suspended context. Replace it with:

- Create the context only if missing.
- If `ctx.state === "suspended"`, call `void ctx.resume()`.
- Do this on every call, including when the context already exists.

`applyRotorGain` and `startRotor`: frequency `82`, gain `0.04` when not silenced, `0` when silenced. Leave the LFO. Leave music URLs, volumes, and the service-worker comments alone.

## Storm — scenery

`constants.ts`: `MAX_RAIN` from 36 to 72. `LASER_SPACING_BONUS` from 100 to 200. Update the laser-cycle comment so it matches the phase table below. Do not change other constants except those.

`drawing.ts`:

- `drawRain`: longer streaks (about 18–28px), a slight diagonal, still one path or a small loop of rects. No `createLinearGradient` per drop.
- `drawTornado`: keep the signature `(ctx, x, frame, phase)`. Draw a taller funnel, about 14 rotating rings tapering toward the base, a wide dust skirt, and about 10 debris rectangles orbiting at different heights. Add a second, smaller funnel about 80px beside the main one, using `phase + 2`, drawn a little more transparent so it reads as depth. No new collision API.
- `drawBackground`: when `biome.id === "storm"`, paint a low cloud shelf (two or three wide translucent ellipses) before returning. Other biomes, add one signature and stop:
  - `cave`: a few stalactite triangles hanging from the top.
  - `dawn`: three soft light shafts (low alpha), the existing sun stays.
  - `underwater`: keep the rays, raise their alpha slightly (still under 0.12).
  - `volcanic`: a lava band along the bottom, about 18px, orange at low alpha, plus a glow above it.
  - `neon`: a skyline of 6–8 flat rectangles along the bottom third, in the biome's mountain colours, behind the playfield pillars (this function is the sky, so draw them as distant buildings).
  - `space`: a crescent (arc plus a dim fill) in the upper right.
- Do not allocate a gradient inside a per-particle loop. A handful of gradients per frame for the tornado is fine.

`drawCoin`: the radius is `PICKUP_SIZE * 0.78`. Change the multiplier to `1.2` so the 3×3 patch reads. Keep the flip squash.

`drawLaserGate`:

- Eye radius 8, separation 11.
- Paint the opening the player should occupy with `rgba(80, 220, 170, 0.18)` across its full rectangle.
- Paint the opening that is charging or firing with an amber fill across the full rectangle (`rgba(255, 180, 60, 0.28)` while charging, stronger while the beam is on), then draw the existing beam on top.
- When the phase is `off`, both openings get the green wash.
- Safe side: charge/burst/thin upper means the lower opening is safe, and the reverse. Both safe when `off`.

## Neon fairness — `helpers.ts` and `biomes.ts` and `index.tsx`

Replace `PHASE_BOUNDARIES` with exactly:

```ts
const PHASE_BOUNDARIES = {
  charge_upper: 0.04,
  burst_upper:  0.22,
  thin_upper:   0.28,
  off_mid:      0.40,
  charge_lower: 0.54,
  burst_lower:  0.72,
  thin_lower:   0.78,
  off_end:      0.90,
} as const;
```

Leave `laserPhase` and `laserPhaseProgress` using that object. Do not rename phases. `laserDeadlyOpening` stays: only burst and thin are deadly. Charge is not.

`biomes.ts` neon weights, must sum to 1:

```ts
neon: [
  { type: "static", weight: 0.34 },
  { type: "moving", weight: 0.26 },
  { type: "narrow", weight: 0.22 },
  { type: "laser", weight: 0.18 },
],
```

`index.tsx`, where the next obstacle type is chosen after a pillar recycles (the block that calls `pickObstacleType` and adds `LASER_SPACING_BONUS`): if the biome is neon and the rolled type is `laser` and the previous obstacle is `laser`, `narrow`, or `moving`, force `type` to `"static"`. Apply the same guard on the space-room spawner if it can emit lasers (it uses `pickObstacleType("space")`, which has no laser, so leave space alone).

## Done

List files changed. Do not claim the game was play-tested.
