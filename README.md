# cf_worth

CFWorth is a Codeforces profile card designer built with Next.js, React, TypeScript and Tailwind CSS. Developed by Yash Sikarwar.

## Frontend preview

Enter a handle like `sample_dev` or select one of 50 sample profiles. Switch between Summit, Graph, Ticket and Mono. Download a PNG or compare two handles. The footer contains the scoring explanation and theme switch.

This version is a demo. It generates deterministic example numbers for arbitrary handles and uses sample rankings, graph lines and landscape avatars. It does not verify that a handle exists or fetch live Codeforces data. Exports are marked DEMO. Profile links include the entered handles and style in the URL. A private preview link requires permission to view.

## Run locally

Use Node.js 22 or 24 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No secrets or Supabase account are needed.

## Verify and build

```sh
npm run typecheck
npm test
npm run build
```

The static site is generated in `out/`. Serve it at the root of a domain. Clipboard and device sharing require HTTPS or localhost and browser support. PNG download works without the Web Share API.

## Implementation

- `app/page.tsx` contains the lookup, leaderboard, sharing and comparison views.
- `app/demo.ts` provides sample data. Replace this with a server-backed data source during API integration.
- `app/card.tsx` draws the cards at 1600 by 880 pixels and exports a pair as one vertically stacked image.
- `app/style.css` defines the responsive layout and themes.

Planned scoring weights are current rating 30%, highest rating 15%, unique problems solved 20%, problem difficulty 15%, contest participation 10%, consistency 10%. These weights are for the next phase. The frontend does not calculate real valuations.

## Artwork

Summit uses a generated mountain engraving. Demo thumbnails use landscape photos from Unsplash, listed in ASSETS.md. Fonts are packaged through Fontsource.
