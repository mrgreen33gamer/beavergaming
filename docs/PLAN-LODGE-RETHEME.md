# Beaver Gaming — lodge retheme, fair stages, live coins

Written 2026-12-16. The owner approved this shape and asked for it on the live site.

## What this is

Beaver Gaming is a night lodge on the water. You walk in and play. The coin nailed to the beam is the same B-Token the games pay. Signing in keeps that coin on the account. The Helicopter stages are posters you can name from the sky, and every gate still has a gap you can fly.

## What ships

1. The website stops wearing a CRT costume. New type, new colour, a timber beam as the only chrome.
2. Game tiles no longer depend on emoji that draw as empty boxes. Real card images stay. Everything else is a drawn poster.
3. B-Tokens show in the header as a number. Guests earn them. Register and sign-in keep them (the merge that already exists).
4. Sign-in and register keep their current endpoints and validation. The forms get the new lodge skin. Their submit logic does not change.
5. Helicopter: storm background becomes weather, not a gray funnel. Neon City lasers get a long tell, a lit safe opening, and they never chain off a narrow or moving pillar. The rotor and effects actually come out of the speakers.

## What does not ship

- No new games.
- No change to crash-course physics.
- No image-API card generation in this pass (no key required to ship).
- Tornadoes and lightning are scenery. They are not hitboxes.
- Daily caps, rank multipliers, and run idempotency stay as they are.

## Ownable idea

Beaver Gaming is a night lodge: the game bays hang under one timber beam, and the coin on that beam is the currency you just earned.

Paste that sentence onto a generic arcade portal and it becomes false. That is the test.

## Visual device

The lodge beam. Full-width, sharp corners, dark timber, a brass edge along the bottom. It carries the wordmark, the genres, and the coin. Delete the beam and the page is a dark card grid. That is why it stays.

## Type

- Display: Bricolage Grotesque, tight, not pixel.
- Body and UI: Geist Sans.
- Press Start 2P and VT323 leave the site chrome. Canvas games may still draw with monospace.
- Money and scores use `tabular-nums`.

## Colour

Night water, not CRT brown, not a purple SaaS gradient.

| Token | Hex | Job |
|---|---|---|
| `--background` | `#0c1210` | page |
| `--surface` | `#141c18` | cards |
| `--surface-2` | `#1c2822` | inset |
| `--border` | `#2c3d34` | lines |
| `--foreground` | `#e7f0ea` | text |
| `--muted` | `#9aafa3` | secondary |
| `--accent` | `#ff7a3c` | play, links |
| `--accent-hot` | `#ffb088` | hover |
| `--crt-green` | `#6dce9a` | earned, positive. Name stays so existing call sites keep working. |
| `--danger` | `#e25b5b` | errors |
| `--coin` | `#f0c14a` | the token numeral and the coin mark only |
| `--beam` | `#241910` | header timber |
| `--beam-edge` | `#c4a574` | brass line under the beam |

Buttons filled with `--accent` use `#0c1210` text. Focus ring stays `--accent`, 2px, offset 2px, `:focus-visible` only. Tap targets at least 44px. `prefers-reduced-motion` drops the hover lift.

## Pages

Keep every section that exists. Restyle it. Do not add a "how it works" list and do not number sections.

- Home: beam, one spillway (headline plus the featured game), the four real stats, the library, the "keep your tokens" close.
- Genre, account, login, register, forgot, reset, verify: same beam, same type, same surfaces.
- Play: the shell buttons stay Pause, Sound, Fullscreen, with the same accessible names the tests already use.

## Coins

Today `grantForRequest` returns `granted: 0` and `reason: "account_required"` for every guest, so the header sits on zero and the register page's promise ("tokens come with you") is false.

After this pass a guest grant writes the guest ledger, keyed by the `bg_sid` cookie, with the same run id idempotency the account path uses. No XP for guests (there is no user row). Register and login already call `mergeGuestBalance`. The header reads `GET /api/economy/balance` and falls back to the on-device ledger only when that request fails. That fallback is what `TokenBalance.test.tsx` locks. Do not remove it.

Copy: "Sign in to keep these on your account." A guest who just earned still sees `+N B-Tokens`.

## Helicopter stages

Seven biomes, unchanged score gates: Cave 0, Dawn 250, Deep Ocean 600, Storm 1100, Volcano 1800, Neon City 2800, Deep Space 4000.

Storm (the poster): layered funnels, debris, a cloud shelf, harder rain, the lightning flash that already exists. Scenery only.

Neon City (the fairness fix):

- Charge lasts about 0.6s. The deadly thin beam lasts about 0.4s. The gap between upper and lower is long enough to cross.
- The opening you should be in is washed green. The opening that is about to close pulses amber across the whole gap, not a 10px eye.
- A laser never follows a laser, a narrow pillar, or a moving pillar. Extra space before and after a laser.
- Laser weight drops from 0.30 to 0.18 so the city is still the laser stage and not a corridor of them.

The other five biomes each get one signature in the background painter: cave teeth, dawn rays, ocean caustics, volcano glow, a space crescent. Pillars stay the thing you dodge.

In-game gold coins draw larger so a 3×3 patch reads on a dark sky. Their score value stays 10.

## Sound

`initAudio` returns immediately when a context already exists, and nothing ever calls `resume()`. The rotor is a 55 Hz sine at gain 0.012, which laptop speakers do not reproduce. Fix: resume on every init, rotor around 82 Hz at gain 0.04, same mute path. Music files stay. Do not retune the tracks.

## Who edits what

| Track | Files | Must not touch |
|---|---|---|
| Site | `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `app/components/**`, `app/account/**`, `app/login/**`, `app/register/**`, `app/forgot/**`, `app/reset/**`, `app/verify/**`, `app/genre/**`, `app/play/**` chrome only | `app/games/**`, `lib/**` |
| Helicopter | `app/games/helicopter/**` | everything else |
| Coins | `lib/platform/server/grant.ts` only | UI, games |

## Done when

- `npx vitest run` passes.
- Header shows a B-Token number, not a beaver emoji as the logo.
- Guest grant increments a balance. The same run id does not pay twice.
- Neon phase boundaries match the table in the helicopter brief.
- `main` is pushed to `origin` so Vercel (project `beavergaming`) can publish it.

## Deploy

Remote is `https://github.com/mrgreen33gamer/beavergaming.git`, branch `main`. Pushing `main` is the live publish. No droplet. No new env vars. Do not print `.env.local`.
