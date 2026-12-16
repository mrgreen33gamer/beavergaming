# Site lodge retheme

Repo: `D:\beavergaming`. Implement this brief. Do not commit. Do not push. Do not start a dev server. Do not run vitest (the lead runs the suite once).

Read `docs/PLAN-LODGE-RETHEME.md` for the idea. This file is the build spec.

## Files you may edit

- `app/globals.css`
- `app/layout.tsx`
- `app/page.tsx`
- `app/components/**` (including new `app/components/CoinMark.tsx`)
- `app/account/**`
- `app/login/**`
- `app/register/**`
- `app/forgot/**`
- `app/reset/**`
- `app/verify/**`
- `app/genre/**`
- `app/play/**` only if a page wraps the game in site chrome. Do not change game loading behavior.

## Files you must not edit

`app/games/**`, `lib/**`, `app/api/**`, `package.json`, `next.config.ts`.

## Fonts

In `app/layout.tsx`, remove `Press_Start_2P` and `VT323`. Load:

- `Geist` as `--font-geist-sans` (already the pattern, `display: "swap"`).
- `Bricolage_Grotesque` from `next/font/google` as `--font-display-face`, subsets `["latin"]`, `display: "swap"`.

Put both variables on `<html>` along with `h-full antialiased`.

## CSS

Replace the `:root` palette with exactly:

```css
--background: #0c1210;
--surface: #141c18;
--surface-2: #1c2822;
--border: #2c3d34;
--foreground: #e7f0ea;
--muted: #9aafa3;
--accent: #ff7a3c;
--accent-hot: #ffb088;
--crt-green: #6dce9a;
--danger: #e25b5b;
--coin: #f0c14a;
--beam: #241910;
--beam-edge: #c4a574;
```

Keep the `@theme inline` mappings and add `--color-coin`, `--color-beam` if useful. Point `--font-display` at `var(--font-display-face)` and `--font-sans` at Geist.

Retarget the type classes. Do not rename them. Every page uses them.

- `.t-display-hero`, `.t-display-xl`, `.t-display-lg`, `.t-display-md`, `.t-display-sm`: `font-family: var(--font-display), sans-serif`; `font-weight: 680`; `letter-spacing: -0.03em`; `line-height: 1.05`. Sizes: hero `clamp(2.4rem, 5vw, 4.25rem)`; xl `clamp(1.8rem, 3vw, 2.4rem)`; lg `1.5rem`; md `1.15rem`; sm `1rem`.
- `.t-body-lg`, `.t-body`, `.t-caption`: Geist, `line-height: 1.5`, weight 400. Sizes 1.2rem, 1.0625rem, 0.875rem.
- `.t-label`: Geist, 0.75rem, weight 600, uppercase, `letter-spacing: 0.12em`.

`body`: background `var(--background)`, color `var(--foreground)`, font Geist. A single soft radial highlight at the top is enough (`rgba(255,122,60,0.06)` fading out). No second green blob. No `background-attachment: fixed`.

`:focus-visible` stays a 2px `--accent` ring, offset 2px.

`.crt::after` scanlines: delete the overlay. `.crt` may remain as `position: relative` so existing class names do not break.

`.pixel-edge`: 1px solid `var(--border)`, border-radius 12px, no hard offset shadow. Hover: border-color `var(--accent)`, `translateY(-2px)`. Under `prefers-reduced-motion: reduce`, no transform and no wiggle animation.

`.tile-emoji` wiggle: remove it.

Add:

```css
.num { font-variant-numeric: tabular-nums; }
```

## Coin mark

Create `app/components/CoinMark.tsx`. A 16×16 inline SVG: a circle filled `currentColor`, a smaller inner ring stroked `var(--beam)`. `aria-hidden`. Callers set `color: var(--coin)`.

Use it everywhere a coin emoji is the currency (header, account balance, earnings). Do not use the beaver emoji as the logo.

## Header

`app/components/Header.tsx` is a server component. Keep that.

The `<header>` is the beam: background `var(--beam)`, `border-bottom: 2px solid var(--beam-edge)`, no rounded corners.

Left: a text link "Beaver" in `.t-display-md`, color `var(--foreground)`. Under it, caption "Free in the browser." in `.t-caption` muted. No emoji.

Genre links stay, same `activeCat` behavior, same hrefs. Active chip: `background: var(--surface-2)`, text `var(--accent)`. Inactive: muted.

Right: `TokenBalance`, then the account name or "Sign in". Sign-in href stays `/login`.

## TokenBalance

Keep the data loading exactly:

- Start null, render an en dash until known.
- Fetch `/api/economy/balance` with credentials. If the JSON `balance` is a number, use it and return.
- On failure, `new Economy(getStorage(), getPlayerId()).getBalance()`.
- Subscribe to `subscribeBalance`.

Do not remove the local fallback. `app/components/__tests__/TokenBalance.test.tsx` must still pass without edits: visible text `0`, `25`, `17`, and an accessible name matching `/b-tokens/i`.

Presentation: `CoinMark` plus `<span className="num">` the balance. `aria-label` stays `` `${balance} B-Tokens` `` or `"Loading token balance"`. Title attribute may say "B-Tokens. Sign in and they stay on your account."

## EarningsHud

Keep the fetch, the award subscription, and the toast timer.

- Toast: if `toast.granted > 0`, show `+N B-Tokens` in `--crt-green` even when signed out.
- Keep a fallback string for `reason === "account_required"`: "Sign in to keep what you earn".
- The collapsed control is no longer the only place the number lives. Show a compact always-visible line: `CoinMark`, the summary balance when known, and session earned when `sessionEarned > 0`.
- A button may still expand the cap details. Keep `aria-expanded`.
- When `summary` is loaded and `signedIn` is false, one line: "Sign in to keep these on your account." Link that line to `/login`.
- Do not hide the balance from guests.

## GameShell

Keep pause, mute, and fullscreen behavior. Accessible names that tests require:

- Pause button: name matches `/pause/i` (keep `aria-label="Pause game"`).
- Resume control in the overlay: name matches `/resume/i`.
- Fullscreen: `/fullscreen/i` (`aria-label="Toggle fullscreen"`).
- Mute: `aria-label` "Mute audio" / "Unmute audio".

Visible labels are words: Pause, Sound or Muted, Full. Not emoji-only buttons. Drop `pixel-edge`. Min height 44px.

## Home, footer, auth, account

`app/page.tsx`: keep the featured game, the four stats (games, genres, 0 downloads, 0 paywalls), `GameLibrary`, and the token close. Rewrite the hero into sentence case:

- Eyebrow: `{n} games · free`
- Headline: "Play in the browser." Second line, accent: "Nothing to install."
- Lead stays true: no installs, no paywalls, account optional.
- Primary button links to `/play/${featured.slug}` and names the featured title.
- Secondary goes to `/genre/arcade`.
- Close section: "Keep your tokens." Body: you earn B-Tokens as you play; a free account takes them to any device. Button to `/register`, label "Create a free account".

`Footer.tsx`: no emoji, no flicker, no "early 2000s". "Beaver Gaming. Free in the browser." and "Essential cookies only. No ads."

`AuthForm.tsx`: do not change `handleSubmit`, the payload, or error handling. Restyle the card (`background: var(--surface)`, border, radius 16px, padding). Labels stay visible. Inputs min-height 44px, background `var(--surface-2)`, text `var(--foreground)`. Errors in `--danger` and in words (already). Submit button min-height 44px, background `var(--accent)`, color `#0c1210`.

Login, register, forgot, reset, verify pages: keep their endpoints, fields, and redirects. They pick up the new type through the classes. Register intro already promises tokens come along. Leave that promise.

`app/account/page.tsx`: replace the coin emoji with `CoinMark` and a `num` span. Same data. Progress bar stays.

`GameTile` and `GameCover`: if `cardImage` exists, keep the `next/image`. Otherwise keep `GameCover` (do not edit `lib/coverArt.ts`). On the cover, the emoji may stay as a secondary mark but the slug's pattern is the picture, and the tile title under it is the name. Remove the CRT overlay class from tiles. Category chip and hover "Play" stay. Hover play label can read "Play".

`GameLibrary` and `CategoryCarousel`: restyle spacing only. Do not change which games render.

## Quality bar

- No new dependencies.
- No emoji as the only logo or the only button label.
- Do not invent a purple gradient, Inter, or a three-column feature row that the page does not already have.
- Contrast: foreground on background, muted on background, and `#0c1210` on `#ff7a3c` must stay readable. Muted `#9aafa3` on `#0c1210` is the floor. Do not lighten the background.
- When you finish, list the files you changed. Do not claim tests passed.
