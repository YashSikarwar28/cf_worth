# CFWorth

[Try CFWorth](https://cf-worth-eight.vercel.app/) · [Codeforces API](https://codeforces.com/apiHelp/methods)

How much would your Codeforces profile be worth if every accepted solution counted toward a price tag? I built CFWorth to give that question a number you can share with friends. The dollar amount is just for fun.

Enter a handle, pick a card style (Summit, Graph, Ticket or Mono), then download a PNG or share the link. Open **Battle Mode** and enter two handles. Higher current Codeforces rating wins. The cards also show who leads in worth, which can be a different person.

The leaderboard shows the 50 highest scores among profiles checked here. The top three get a podium. Scroll through ranks 4–50 below it, twelve at a time. A profile keeps its last score until someone looks it up again after 24 hours.

Your CFWorth rank counts every checked profile, even outside the top 50. Scores sort from highest to lowest, with lowercase handles breaking ties alphabetically. If you’re #24 and tourist is #2, you’re 22 places behind. This is a ranking within CFWorth. Codeforces has its own rating system.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/YashSikarwar28/cf_worth.git
cd cf_worth
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). You can try the app without a Codeforces key or database. Local rankings disappear when the server restarts.

```sh
npm test
npm run typecheck
npm run build
npm start
```

## What gets counted

The server reads user.info, user.rating and paginated user.status from the [official API](https://codeforces.com/apiHelp/methods). It counts rated contests from rating history, and distinct accepted problems by contest or problem set and index. Profiles with missing ratings show an em dash. Incomplete API requests fail without storing a partial result. Histories over 100,000 submissions are declined. Very large profiles or busy queues may exceed the hosting timeout.

## How the score works

[The scoring function](lib/scoring.ts) uses a fraction from 0 to 1 for each component. Multiply by its weight, sum, multiply by 2,000 and round to the nearest dollar. The maximum is $200,000.

| Component | Weight | Fraction before capping |
|---|---:|---|
| Rating | 30% | Current / 4,000 |
| Peak | 15% | Maximum / 4,000 |
| Solves | 20% | Square root of (unique solves / 3,000) |
| Difficulty | 15% | Sum of individually clamped (difficulty − 800) / 2,000 divided by the greater of 25 and the rated solve count |
| Contests | 10% | Square root of (rated contests / 250) |
| Consistency | 10% | Rolling seven-day periods with an accepted submission / 12 over the last 84 days |

Unrated accounts earn zero rating points. Unrated problems count toward solves but do not contribute to difficulty. Repeat accepts can contribute to active weeks but never add extra solves.

## Persistent storage

Without credentials the app keeps up to 1,000 cached records per process and a process-local queue. For multiple server instances use a dedicated Supabase project.

1. Generate a random 32-byte server token (hex) using a secure password manager. In a local copy of [supabase.sql](supabase.sql), replace TOKEN_SHA256 with the SHA-256 hex digest of the exact token string. Run the SQL in a new Supabase project. The database restricts table access and checks the token on each storage request.
2. Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and CF_STORAGE_TOKEN (the original token) in server environment variables. Never put the token in client code or commit it.
3. Redeploy the Next.js application. Check that a lookup persists across a restart. Open `/api/leaderboard?handle=tourist` after looking up tourist and verify `shared` is true and `standings.ranks.tourist` has a position.

Successful lookups store a public handle, summary statistics, rating history, avatar reference and timestamp. Calculations refresh on lookup after 24 hours. Leaderboard records retain each last known score until refreshed or removed. The same server coalesces concurrent requests for the same handle. Supabase coordinates 2.2-second request slots across instances. No visitor login required.

## Deploy on Vercel

Import the repository as a Next.js project with the root directory set to `./`. The API routes need a server runtime. Add the three variables above under **Settings → Environment Variables** for Production, then redeploy.

Enable **Web Analytics** in the project dashboard. The production layout mounts `@vercel/analytics/next` once. Local and preview builds skip it.

If you change domains, update the canonical URL in [app/layout.tsx](app/layout.tsx), [robots.txt](public/robots.txt) and [sitemap.xml](public/sitemap.xml).

## Where things live

- [app/page.tsx](app/page.tsx) handles lookup, comparison and the leaderboard.
- [app/card.tsx](app/card.tsx) draws the cards on canvas. Download works as a fallback when the browser cannot share files.
- [lib/codeforces.ts](lib/codeforces.ts) fetches public data and paginates submissions.
- [lib/store.ts](lib/store.ts) handles caching, request pacing and shared rankings.

Built by [Yash Sikarwar](https://github.com/YashSikarwar28). CFWorth is an independent project and has no affiliation with Codeforces.
