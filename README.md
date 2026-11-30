# ProTh!nk

Foods ranked by grams of protein per US dollar. The brand is written **ProTh!nk**. The site slug is `prothink`, and the domain is [getprothink.com](https://getprothink.com).

The board is mobile-first: each row shows the food, store, country, package, local price, USD price, protein in the package, and protein per $1. Default sort is protein per dollar, highest first. Every row has the date it was checked and a link to the source.

Prices are shelf snapshots. They are not a live feed. US dollars come from a stored exchange-rate table (ECB reference rates via [Frankfurter](https://www.frankfurter.app/), dated on the rate row). The app never invents a live FX quote.

## Run it

```bash
npm install
npm run dev
```

The site builds and runs with no environment variables. Reads use the checked seed list in `src/lib/seed-data.ts`. Email, admin, and database writes stay off until the keys below are set.

```bash
npm run build
```

## Environment variables

Copy `.env.example` to `.env.local`. Every variable is optional for a preview.

| Variable | Required to | What it does |
| --- | --- | --- |
| `DATABASE_URL` | Persist anything | Neon (or another Postgres) connection string from the Vercel Marketplace. |
| `RESEND_API_KEY` | Send mail | Resend API key. Signup, the owner inquiry email, and the newsletter stay disabled without it. |
| `RESEND_AUDIENCE_ID` | Add contacts and broadcast | Resend **segment** id. Resend renamed audiences to segments. New contacts are added to this segment, and the weekly broadcast targets it so Resend handles unsubscribes. |
| `RESEND_FROM_EMAIL` | Send from your domain | Verified sender. Defaults to `ProTh!nk <newsletter@getprothink.com>`. |
| `ADMIN_TOKEN` | Call `/api/admin/*` | Send `Authorization: Bearer <token>`. If unset, admin routes return 503. |
| `OWNER_EMAIL` | Receive sponsor inquiries | Resend emails this address when someone uses the sponsor form. |
| `NEXT_PUBLIC_SITE_URL` | Canonical links | Defaults to `https://getprothink.com`. Used by the sitemap, Open Graph, and newsletter links. |

## Database

Postgres is Neon, installed from the Vercel Marketplace so `DATABASE_URL` is injected into the project:

```bash
npx vercel@latest integration add neon
npx vercel@latest env pull .env.local --yes
npm run db:migrate
npm run db:seed
```

`db:seed` applies `db/migrations/*.sql` and upserts foods, FX rates, and the open sponsor slot. The Drizzle schema in `src/lib/schema.ts` matches those tables. The runtime client is `@neondatabase/serverless` with Drizzle (`src/lib/db.ts`), created only when `DATABASE_URL` is set, so `next build` does not need a database.

Tables: `entries`, `price_history`, `submissions`, `signups`, `zero_result_searches`, `pageviews`, `sponsor_weeks`, `sponsor_clicks`, `sponsor_inquiries`, `errors`, `fx_rates`.

If `DATABASE_URL` is set but the database is unreachable or not migrated, the board falls back to the seed list and says so.

## What the site does

- **Home** (`/`): leaderboard, filters for country, store, and category, search, and sort. A search with no matches is stored in `zero_result_searches` when the database is connected.
- **Food** (`/food/[slug]`): protein per dollar, label notes, source link, and a price-history chart in local currency.
- **Submit** (`/submit`): a price goes to the review queue. It is not published.
- **Signup**: honeypot field, blocks obvious test and disposable addresses, adds the contact to the Resend segment.
- **Sponsor bar**: the active row in `sponsor_weeks`. Dismissed in the browser. Clicks go to `/go/[sponsor]`, which logs the click and redirects only to that sponsor's stored URL.
- **Sponsor** (`/sponsor`): subscriber count and pageviews for the current month, read from the database (zeros when the database is off). Offer is $25/week for the bar plus a Sponsored by line in the newsletter. The form is saved and emailed to `OWNER_EMAIL`.
- **SEO**: titles, descriptions, `sitemap.xml`, `robots.txt`, and a generated Open Graph image.

Pageviews are a daily counter per path, incremented when a page renders.

## Admin API

All routes require `Authorization: Bearer $ADMIN_TOKEN`.

| Method | Path | Body |
| --- | --- | --- |
| GET | `/api/admin/queue` | Pending submissions. |
| POST | `/api/admin/approve` | `{ "id": 1, "decision": "approve" \| "reject", "note": "optional" }`. Approve creates or updates the entry and adds a price-history row. |
| GET | `/api/admin/stats` | Subscribers, monthly pageviews, pending submissions, entries, clicks, inquiries, errors. |
| GET | `/api/admin/searches` | Zero-result searches, grouped. |
| GET | `/api/admin/entries` | Current board. |
| POST | `/api/admin/entries` | Upsert a food and add a price point. |
| GET | `/api/admin/fx` | Stored rates. |
| POST | `/api/admin/fx` | `{ "currency": "GBP", "usdPerUnit": 1.3, "asOf": "2026-11-30", "source": "..." }`. |
| GET / POST | `/api/admin/sponsors` | List or upsert a sponsor week. Setting `active: true` turns the others off. |
| GET | `/api/admin/newsletter` | Rendered digest JSON, including HTML. |
| POST | `/api/admin/newsletter` | `{ "mode": "test", "to": "you@example.com" }` or `{ "mode": "broadcast" }`. |

## Newsletter

The template is `emails/weekly-digest.tsx` (React Email). It lists the top 5 foods, notable price changes (only when a second checked price exists), one meal-prep idea, and the Sponsored by line. Broadcasts include `{{{RESEND_UNSUBSCRIBE_URL}}}` so Resend can unsubscribe people.

```bash
npm run newsletter -- --test you@example.com
npm run newsletter -- --broadcast
```

The same actions are the admin POST above. A broadcast needs `RESEND_API_KEY`, `RESEND_AUDIENCE_ID`, and a verified `RESEND_FROM_EMAIL`.

## Seed list

Checked 30 November 2026. Protein is the label math in each entry's notes in `src/lib/seed-data.ts`. Clubcard and undated strikethrough prices are not used. Items were left out when a retailer page did not publish both a price and a protein figure. That includes Walmart.ca Great Value large eggs (CA$3.93 on 30 Nov 2026, no grams on the listing) and No Frills No Name large eggs (CA$3.93, no grams).

FX on 30 Nov 2026, ECB via Frankfurter: 1 GBP = 1.30481807 USD, 1 CAD = 0.70037806 USD, 1 PHP = 0.01568566 USD.

| Food | Store | Country | Package | Price | Protein | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Tesco crunchy peanut butter | Tesco | UK | 340 g | £0.95 | 94.18 g | https://www.tesco.com/shop/en-GB/products/264769567 |
| Stockwell & Co crunchy peanut butter | Tesco | UK | 340 g | £0.90 | 82.28 g | https://www.tesco.com/shop/en-GB/products/300388214 |
| East End red split lentils | Tesco | UK | 500 g dry | £1.50 | 119 g | https://www.tesco.com/shop/en-GB/products/261633312 |
| Everyday Essentials chicken breast fillets | Aldi | UK | 1 kg | £4.24 | 259 g | https://www.aldi.co.uk/product/everyday-essentials-chicken-breast-fillets-000000000000365448 |
| Great Value cage-free large white eggs | Walmart | US | 12 count | $1.67 | 72 g | https://www.walmart.com/ip/Great-Value-Cage-Free-Large-White-Eggs-12-Count/421705528 |
| Creamfields skimmed UHT milk | Tesco | UK | 1 L | £0.65 | 36 g | https://www.tesco.com/shop/en-GB/products/299914291 |
| Tesco crunchy 100% peanut butter | Tesco | UK | 340 g | £2.00 | 96.9 g | https://www.tesco.com/shop/en-GB/products/323505065 |
| Great Value chicken breasts, 8 lb | Walmart | US | 8 lb | $19.97 | 736 g | https://www.walmart.com/ip/Great-Value-All-Natural-Boneless-Skinless-Chicken-Breast-8-lb-Frozen/124757727 |
| Tesco tuna chunks in spring water, 4 pack | Tesco | UK | 4 × 145 g | £2.49 | 101.59 g | https://www.tesco.com/shop/en-GB/products/303882239 |
| Tesco British skimmed milk | Tesco | UK | 2.272 L | £1.75 | 81.79 g | https://www.tesco.com/shop/en-GB/products/254656508 |
| Tesco British semi-skimmed milk | Tesco | UK | 2.272 L | £1.75 | 81.79 g | https://www.tesco.com/shop/en-GB/products/254656543 |
| Great Value chicken breasts, 5 lb | Walmart | US | 5 lb | $14.94 | 460 g | https://www.walmart.com/ip/Great-Value-All-Natural-Boneless-Skinless-Chicken-Breasts-5-lb-Frozen/36179444 |
| Tesco sardines in tomato sauce | Tesco | UK | 120 g | £0.60 | 22.2 g | https://www.tesco.com/shop/en-GB/products/258574345 |
| Glenryck sardines in tomato sauce | Tesco | UK | 120 g | £0.75 | 21.6 g | https://www.tesco.com/shop/en-GB/products/322446406 |
| Tesco tuna chunks in spring water | Tesco | UK | 145 g | £0.80 | 25.4 g | https://www.tesco.com/shop/en-GB/products/303887546 |
| Tesco British chicken breast, 1 kg | Tesco | UK | 1 kg | £7.00 | 215 g | https://www.tesco.com/shop/en-GB/products/323658459 |
| Ashfields chicken breast fillets | Aldi | UK | 650 g | £4.69 | 139.43 g | https://www.aldi.co.uk/product/ashfields-chicken-breast-fillets-000000000000383730 |
| Tesco British chicken breast, 650 g | Tesco | UK | 650 g | £4.95 | 139.75 g | https://www.tesco.com/shop/en-GB/products/294007923 |
| Ashfields diced chicken breast | Aldi | UK | 400 g | £2.99 | 85.92 g | https://www.aldi.co.uk/product/ashfields-diced-chicken-breast-000000000000384368 |
| Century Tuna flakes in vegetable oil | SM Markets | PH | 155 g | ₱38.50 | 19.38 g | https://smmarkets.ph/century-tuna-flakes-in-vegetable-oil-jr-155g-10210257.html |
| Tesco British chicken breast, 320 g | Tesco | UK | 320 g | £2.44 | 68.8 g | https://www.tesco.com/shop/en-GB/products/320661079 |
| Great Value chicken breasts, 3 lb | Walmart | US | 3 lb | $9.84 | 276 g | https://www.walmart.com/ip/Great-Value-All-Natural-Boneless-Skinless-Chicken-Breasts-3-lb-Frozen/10414680 |
| Great Value plain nonfat Greek yogurt | Walmart | US | 32 oz | $3.28 | 85 g | https://www.walmart.com/ip/Great-Value-Greek-Plain-Nonfat-Yogurt-32-oz-Tub/26559565 |
| Great Value chunk light tuna in water | Walmart | US | 5 oz | $0.96 | 24 g | https://www.walmart.com/ip/Great-Value-Chunk-Light-Tuna-in-Water-5-oz/11965048 |
| Adams 100% natural crunchy peanut butter | Zehrs | CA | 500 g | CA$6.49 | 125 g | https://www.zehrs.ca/en/100-natural-crunchy-peanut-butter/p/20367670002_EA |
| Great Value 4% cottage cheese, 24 oz | Walmart | US | 24 oz | $2.97 | 72 g | https://www.walmart.com/ip/Great-Value-4-Milkfat-Minimum-Small-Curd-Cottage-Cheese-24-oz/10315022 |
| Tesco high protein natural yogurt | Tesco | UK | 500 g | £1.95 | 56.5 g | https://www.tesco.com/shop/en-GB/products/318185069 |
| Tesco fat free cottage cheese | Tesco | UK | 300 g | £1.65 | 30.3 g | https://www.tesco.com/shop/en-GB/products/294770087 |
| Tesco high protein cottage cheese | Tesco | UK | 300 g | £1.75 | 42.9 g | https://www.tesco.com/shop/en-GB/products/330780062 |
| Great Value 4% cottage cheese, 16 oz | Walmart | US | 16 oz | $2.32 | 48 g | https://www.walmart.com/ip/Great-Value-4-Milkfat-Minimum-Small-Curd-Cottage-Cheese-16-oz/10315021 |
| Cauldron organic tofu | Tesco | UK | 396 g | £2.90 | 51.48 g | https://www.tesco.com/shop/en-GB/products/266727466 |
| Piatnica high-protein cottage cheese | Tesco | UK | 200 g | £1.25 | 28 g | https://www.tesco.com/shop/en-GB/products/316784446 |
| Tesco large free range eggs | Tesco | UK | 12 eggs | £3.35 | 92.4 g | https://www.tesco.com/shop/en-GB/products/260298456 |
| Graham's protein cottage cheese | Tesco | UK | 200 g | £1.65 | 30 g | https://www.tesco.com/shop/en-GB/products/322245431 |
| The Tofoo Co. naked tofu | Tesco | UK | 280 g | £2.50 | 46.2 g | https://www.tesco.com/shop/en-GB/products/294476706 |
| Tesco Plant Chef organic firm tofu | Tesco | UK | 300 g drained | £1.95 | 33.9 g | https://www.tesco.com/shop/en-GB/products/314834869 |
| Tesco 0% fat Greek style yogurt | Tesco | UK | 500 g | £1.15 | 31 g | https://www.tesco.com/shop/en-GB/products/274510599 |
| Tesco skinless boneless sardines | Tesco | UK | 90 g | £1.20 | 15.6 g | https://www.tesco.com/shop/en-GB/products/282996777 |
| Tesco Finest 0% fat Greek yogurt | Tesco | UK | 500 g | £2.60 | 49 g | https://www.tesco.com/shop/en-GB/products/275281049 |
| Equate whey protein, chocolate | Walmart | US | 18 servings | $16.59 | 540 g | https://www.walmart.com/ip/Equate-Whey-Protein-Supplement-Chocolate-32oz/1705988100 |
| Tesco full fat cottage cheese | Tesco | UK | 300 g | £1.65 | 26.7 g | https://www.tesco.com/shop/en-GB/products/323492061 |
| Optimum Nutrition Gold Standard whey, vanilla | Walmart | US | 16 servings | $29.97 | 384 g | https://www.walmart.com/ip/Optimum-Nutrition-Gold-Standard-100-Whey-Protein-Powder-Vanilla-Ice-Cream-16-Servings/20119609144 |
| Creamfields Greek style yogurt | Tesco | UK | 500 g | £0.95 | 20 g | https://www.tesco.com/shop/en-GB/products/307348303 |
| Tesco Greek style yogurt | Tesco | UK | 500 g | £1.15 | 18.5 g | https://www.tesco.com/shop/en-GB/products/258170229 |
| Specially Selected yellowfin tuna steak | Aldi | UK | 200 g | £4.29 | 50.4 g | https://www.aldi.co.uk/product/specially-selected-wild-caught-yellowfin-tuna-steak-000000000000554681 |

Canada and the Philippines are short on purpose. Pages that showed only a price, or protein figures that did not agree across label sources, were left off.

## Deploy

Connect the repo to Vercel. The framework is Next.js. Add Neon from the Marketplace, then Resend and `ADMIN_TOKEN` / `OWNER_EMAIL` when you want mail and the review tools. Previews work before any of that.
