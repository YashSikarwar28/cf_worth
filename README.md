# CFWorth

Enter a Codeforces handle to generate a shareable card from public profile data, compare two handles or see the highest scores checked here. This project by Yash Sikarwar uses Next.js, TypeScript and Tailwind. Values are for entertainment.

## Local development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:3000. No Codeforces key is required. Run `npm test`, `npm run typecheck`, `npm run build` and `npm start` to verify and serve the production application. Use a Next.js server, not static export.

## What gets counted

The server reads user.info, user.rating and paginated user.status from the [official API](https://codeforces.com/apiHelp/methods). It counts rated contests from rating history, and distinct accepted problems by contest or problem set and index. Profiles with missing ratings show an em dash. Incomplete API requests fail without storing a partial result. Histories over 100,000 submissions are declined. Very large profiles or busy queues may exceed the hosting timeout.

## Scoring v1

Each component uses a fraction from 0 to 1. Multiply by its weight, sum, multiply by 2,000 and round to the nearest dollar. The maximum is $200,000.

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
3. Redeploy the Next.js application. Confirm a lookup persists across a restart and /api/leaderboard reports shared true.

Successful lookups store a public handle, summary statistics, rating history, avatar reference and timestamp. Calculations refresh on lookup after 24 hours. Leaderboard records retain each last known score until refreshed or removed. The same server coalesces concurrent requests for the same handle. Supabase coordinates 2.2-second request slots across instances. No visitor login required.

Card exports use canvas. Clipboard and native sharing require compatible browsers and HTTPS or localhost. The mountain artwork is generated. The old preview used demo avatars listed in ASSETS.md.
