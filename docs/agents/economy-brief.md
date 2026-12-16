# Guest B-Tokens actually credit

Repo: `D:\beavergaming`. Edit only `lib/platform/server/grant.ts`. Do not commit, push, start a server, or run tests.

## Bug

`grantForRequest` returns `granted: 0` and `reason: "account_required"` for every signed-out player. Register and login already merge the guest ledger onto the account via `mergeGuestBalance`. The register form promises those tokens come along. They never accumulate, so the header stays at zero.

## Change

Replace the `if (!user)` block so a guest is paid on the guest ledger.

- `const guestId = await resolveGuestId()`
- `const economy = new Economy(storage, guestId)`
- If `runId` is set, read `storage.get<boolean>("grant-run", `${guestId}:${runId}`)`. When it is already set, return `granted: 0`, the current balance, `signedIn: false`, `xp: 0`, `level: 1`, `rank: rankFor(1).name`. Do not set `reason`.
- Otherwise `const granted = await apply(economy)`.
- If `runId` is set, `storage.set("grant-run", `${guestId}:${runId}`, true)`.
- Return `granted`, `await economy.getBalance()`, `signedIn: false`, `xp: 0`, `level: 1`, `rank: rankFor(1).name`. No `reason`. No XP write. Guests have no user row.

Leave the signed-in branch identical, including its idempotency key `${user.id}:${runId}`, the rank multiplier, and `addXp`.

Leave the `GrantOutcome` type alone so `reason?: "account_required"` still type-checks for old clients. Just stop producing that reason.

Do not edit routes, UI, or tests.

When finished, quote the new guest branch and stop.
