# Pick Me Vintage

An online vintage and thrift shop for Tunisia. Every piece is one of a kind, prices are in dinars, delivery goes anywhere in Tunisia and customers pay cash on delivery. When a shopper adds a piece to their bag it is held for them for 15 minutes, so nobody else can order it at the same time.

The shop is in French. The owner's guide is in [docs/GUIDE.md](docs/GUIDE.md) (French).

## Screenshots

| Home                                    | Shop                                            |
| --------------------------------------- | ----------------------------------------------- |
| ![Home page](docs/screenshots/home.png) | ![Shop with filters](docs/screenshots/shop.png) |

| Product                                       | Bag with the 15 minute hold      |
| --------------------------------------------- | -------------------------------- |
| ![Product page](docs/screenshots/product.png) | ![Bag](docs/screenshots/bag.png) |

| Delivery form                                   | Order received                                           |
| ----------------------------------------------- | -------------------------------------------------------- |
| ![Checkout form](docs/screenshots/checkout.png) | ![Order confirmation](docs/screenshots/confirmation.png) |

| Admin: orders to call and ship                     | Admin: dashboard                                         |
| -------------------------------------------------- | -------------------------------------------------------- |
| ![Admin orders](docs/screenshots/admin-orders.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |

<img src="docs/screenshots/mobile-track.png" alt="Order tracking on a phone" width="300">

The clothing photos are placeholder illustrations made by the demo seed script.

## How an order works

1. The shopper adds pieces to the bag. Each one is held for 15 minutes; opening the delivery form adds 20 more (never more than an hour in total).
2. At checkout they give their name, a Tunisian phone number, the governorate, the city and the address. Email is optional. No account, no card.
3. Placing the order marks the pieces as sold in one database transaction, so a piece can never be sold twice.
4. In the admin, the owner calls the customer and moves the order along: **À confirmer → Confirmée → Chez le livreur → Livrée** (cash collected). Cancelled orders and refused parcels put the pieces back on sale automatically.
5. The customer can follow the order on `/track` with the order number and their phone number.

## Features

**Shop**

- Shop page with search, filters (category, size, era, condition, colour, price) and sorting, all kept in the URL
- Product pages with a photo gallery, measurements in cm, an honest condition grade and similar pieces
- 15 minute holds backed by a unique constraint, so two shoppers can't grab the same piece
- Cash-on-delivery checkout with Tunisian phone validation (`22 123 456`, `+216…`) and the 24 governorates
- Flat delivery fee, free above a threshold (`src/features/cart/totals.ts`)
- Order tracking by order number + phone, without an account
- Drops calendar, "Vendre chez nous" form with photo uploads (no account needed)
- Light and dark themes, responsive layouts

**Admin** (`/admin`, email + password login)

- Orders by status with call and WhatsApp buttons, private notes per order
- Dashboard: cash collected, cash still to collect, a 30-day chart and a to-do list
- Product management with photo upload and reordering, measurement templates per category
- Drops and "sell to us" requests
- Change password page

**Email (optional)**

Without email the shop works fully. Once [Resend](https://resend.com) is set up (`EMAIL_PROVIDER=resend`), these switch on by themselves: customer accounts with magic links (wishlist, saved addresses, order history), order confirmation emails, new-order alerts to the owner, the newsletter, drop reminders and "notify me" alerts.

**Quality**

- Rate limiting (orders per IP and per phone, logins, tracking), a Content Security Policy, uploaded images checked and stripped of EXIF/GPS data
- SEO: sitemap, robots.txt, Open Graph images and JSON-LD
- Unit, integration and end-to-end tests, including automated accessibility checks

## Tech stack

- **Framework:** Next.js 16 (App Router, Server Actions), React 19, TypeScript
- **Database:** PostgreSQL with Prisma 7
- **Auth:** Auth.js (password login for the admin, optional magic links for customers)
- **Styling:** Tailwind CSS 4, shadcn/ui, Motion
- **Forms:** React Hook Form and Zod
- **Images:** sharp, with local disk, Vercel Blob or S3-compatible storage
- **Email:** Resend, or printed to the console
- **Testing:** Vitest, Playwright and axe

## Running it locally

You need Node.js 20.9 or newer and a PostgreSQL database.

```bash
npm install
cp .env.example .env
```

In `.env`, set `DATABASE_URL` and `AUTH_SECRET` (`npx auth secret` makes one). Then:

```bash
npm run db:migrate   # create the tables
npm run db:seed      # demo data: 44 pieces, orders, an admin
npm run dev
```

Open <http://localhost:3000>. The demo admin is `admin@pickmevintage.test` with the password `demo-admin-password`, at <http://localhost:3000/signin/admin>.

## Setting up the real shop

`npm run db:seed` wipes the database, so never run it on the real shop. On a fresh production database:

```bash
npm run db:deploy                                   # tables
npm run shop:setup                                  # the categories
npm run admin:create -- owner@example.com "a long password"
```

`admin:create` also resets the password of an existing admin. Contact details shown on the site (phone, Instagram, email) are at the top of [src/lib/site.ts](src/lib/site.ts); empty values are hidden.

### Deploying on Vercel

- Connect a Postgres database (for example Neon from the Vercel marketplace), which sets `DATABASE_URL`.
- Create a Blob store and connect it to the project, which sets `BLOB_READ_WRITE_TOKEN`. Set `STORAGE_DRIVER=blob`.
- Set `AUTH_SECRET`, `SITE_URL` (the public address) and `CRON_SECRET`.
- The `vercel-build` script runs the migrations before each build.
- The daily cron in `vercel.json` cleans up old holds and rate-limit rows.

## Tests

```bash
npm test                  # unit tests
npm run test:integration  # needs PostgreSQL on port 5433
npm run build             # the end-to-end tests run the production build
npm run test:e2e          # needs PostgreSQL on port 5433
```

The integration and end-to-end tests create their own databases (`pick_me_vintage_test` and `pick_me_vintage_e2e`). To use a different server, set `TEST_DATABASE_URL` and `E2E_DATABASE_URL`.

The end-to-end suite covers a cash-on-delivery order and its tracking, form validation, two shoppers competing for one piece, admin product creation, order handling and login, plus axe WCAG 2.1 AA checks on public and admin pages in both themes.
