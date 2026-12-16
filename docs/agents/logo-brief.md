# Beaver wordmark needs a real mark

Repo: D:\beavergaming. Edit only:

- app/components/Header.tsx
- a new app/components/BeaverMark.tsx

Header is an async server component. The mark must be a server-safe SVG component with no hooks and no browser APIs.

## Why

The header is text "Beaver" plus the caption "Free in the browser." The beaver emoji drew blank on Windows, so do not use an emoji as the logo. Draw a small geometric beaver mark in SVG: side view, one flat tooth, paddle tail suggested, lodge browns. Use currentColor or the existing CSS variables (--foreground, --accent, --coin) so it follows the lodge theme. About 36px tall. aria-hidden because the h1 text "Beaver" remains the accessible name. The mark sits beside the word, not instead of it.

Do not change nav, Board, TokenBalance, or auth links. Do not edit GameShell, games, or globals.css unless a class on the link is required, and prefer Tailwind already used in Header.

Do not commit.
