# CHRONOS

Build a trading bot, race it against five others, and find out exactly why it won or lost.

**[Play it here](https://chronos-arena.vercel.app)**

## Write a bot

```js
function onStep(m) {
  return { bid: Math.floor(m.fair) - 2, ask: Math.ceil(m.fair) + 2, size: 30 };
}
```

Press **Code** in the arena, paste it, run the match, and enter it in the league.

## How it works

- A C++20 exchange runs in your browser as WebAssembly. The same match always gives the same result.
- Every point is explained, and the parts add up exactly.
- **The smallest market that beats you:** delta debugging cuts about 1,000 events down to the few that matter.
- **What really cost you:** the match is played again without your orders in each stretch, and without each rival.
- **Traps:** build a market of at most 12 events that beats the league leader. It counts only if another bot makes money in it.
- Advice is tested in 200 other markets, with a strict check for luck.
- **Learn by fixing bots:** ten missions, each tested in 100 markets or more, so luck does not pass them.
- **Accounts are optional.** Sign in with Google or GitHub to keep missions and bots, and to get a page you can share.
- **Classes:** a teacher shares a code and sees who finished which mission.
- Rewind any match and see the order book, the queue and your trades at every step.
- The server replays every league bot itself, in 100 markets that stay sealed until the day is over.

## How it is tested

- One million random orders compared with a second, simpler engine
- The native and browser engines must agree on 50 markets
- 10,000 simulated power cuts must not lose a confirmed order
- In every smallest market the tests look at, taking away any one event breaks the result
- 15 hostile bots must all be stopped by the sandbox
- About 50 checks with made-up people cover signing in, privacy, classes and deleting an account, including what a stranger must not be able to do

## Folders

| Folder | What is in it |
|---|---|
| `engine/` | Order book, market, bots, match, autopsy, and their tests |
| `exchange/` | The log, crash recovery and the simulated disk |
| `bindings/` | The bridge to JavaScript, and `build.sh` |
| `web/` | The Next.js site, its API and its tests |
| `docs/` | The rules and the design decisions |

## Run it

The site needs Node 22 or newer, and a Neon database in `DATABASE_URL`.

```
cd web
npm install
vercel env pull .env.local
npm run migrate
npm run dev
```

Tests: `npm test`, `npm run attack`, and `npm run lint` in `web/`. For accounts, start `npm run accounts:server`, then run
`npm run accounts` in a second terminal. It uses a stand-in for Google and GitHub, and the database in `.env.local`.

### Turn on accounts

Without keys the site works, but nobody can sign in. Each pair of keys switches on one button:

| Where to make the keys | Callback address | Variables |
|---|---|---|
| Google Cloud, OAuth client of type "Web application" | `https://<your site>/api/auth/callback/google` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| GitHub, Settings, Developer settings, OAuth Apps | `https://<your site>/api/auth/callback/github` | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |

On your own computer, use a separate pair of keys and set `BETTER_AUTH_URL=http://localhost:3000`.

The engine needs CMake and a C++20 compiler (Linux, Mac or WSL):

```
cmake -S . -B build
cmake --build build
ctest --test-dir build --output-on-failure
```

After changing C++, run `./bindings/build.sh` with Emscripten 4.0.9 and commit `web/src/engine/chronos.js`.

The AI coach is off until `COACH=on` is set and Vercel AI Gateway is enabled for the account.

## Limits

The market is simplified. Winning here does not mean a bot would make real money.

## Licence

[MIT](LICENSE)
