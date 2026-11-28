# GamCut

GamCut is a barber directory with public portfolios, barber follows, reviews, and a private admin review queue. It uses Node.js 24, serves the pages and JSON API from one process, and supports local SQLite or PostgreSQL.

## Run locally

1. Install Node.js 24 or newer.
2. Run `npm start` in this folder.
3. Open `http://localhost:3000`.

Without `DATABASE_URL`, SQLite data is stored in the existing `data/goodcut.sqlite` file (the legacy filename is kept to preserve existing listings). Set `DATABASE_URL` to use PostgreSQL in production. Only approved barber profiles with contact numbers appear in the directory. Back up the local SQLite file to preserve local data.

## Barber profiles and portfolios

The join form requires an email and a unique password of at least 12 characters. Passwords are stored as salted scrypt hashes. Barber profiles stay private until approved by an administrator; only then can the barber sign in at `add.html` using an HttpOnly, SameSite session cookie and publish or delete portfolio photos. Uploaded JPEG, PNG, and WebP images are validated and limited to 2 MB.

Customers can open a barber's Facebook-style public portfolio, follow or unfollow the barber without an account, browse work photos, and contact them through WhatsApp. A visitor's follow identifier is stored in their browser; the server stores only its hash. If a browser's local data is cleared, that browser's follow state cannot be recovered.

### Barber verification and scam review

Review every pending submission before approval. Call the submitted business number and confirm the barber or shop, then mark **Phone checked** in the pending review queue; GamCut requires that check before approval. After approval, open the public portfolio from **All barber profiles** to inspect photos and business details. The **Contact checked** badge means contact details were checked; it is not proof of legal identity, ownership, or a professional license. Do not collect or store government ID in this starter app. **Delete profile** permanently removes that barber and their reviews, follows, and portfolio photos; reject scam submissions while they are pending.

The `Contact.html` page accepts private developer feedback. Submissions are stored in SQLite locally or PostgreSQL when `DATABASE_URL` is configured, and can be read, marked reviewed, or reopened from the admin-only Developer feedback section at `/review.html`. The optional email address is shown only in that admin queue; the form does not send email automatically.

Set `ADMIN_API_TOKEN` in the ignored `.env` file to a random secret of at least 32 characters. In PowerShell, generate a value with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and save it as `ADMIN_API_TOKEN`; run it again for `RATE_LIMIT_SECRET`. Restart the server and open `/review.html`; paste the same admin token to unlock all moderation tools. The page keeps it in memory only and clears it when locked.

The review API is also available directly: `GET /api/admin/barbers/pending`, then `POST /api/admin/barbers/{id}/decision` with `{"status":"approved"}` or `{"status":"rejected"}`, using `Authorization: Bearer <token>`.

## Donations

Copy `.env.example` to `.env` if you do not already have a local `.env`, then set `WAVE_GAMBIA_ACCOUNT_NAME` and `WAVE_GAMBIA_PHONE` to the Wave recipient donors should use. The local Wave flow is a manual transfer: the donor sends money in Wave, submits the transaction ID, and the claim stays out of the total until you check the receipt and confirm it at `/review.html`.

International card checkout uses Stripe in USD. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `PUBLIC_URL` in `.env`; configure the Stripe webhook endpoint as `https://your-domain/api/webhooks/stripe`. The Stripe merchant account must be registered in a Stripe-supported business country. The Gambia is not currently on Stripe's supported merchant-country list. Successful card totals are updated only from Stripe's signed webhook.

Never paste payment-provider secrets into chat or browser code. `.env` is ignored by Git; do not commit it.

## Free hosting (Netlify + Supabase)

`netlify.toml` configures a Netlify site build, static asset allowlist, and a serverless API function. Netlify assigns the site a `netlify.app` subdomain. The API uses the Supabase PostgreSQL database because Netlify's filesystem is temporary.

1. Connect this GitHub repository to Netlify and deploy the `main` branch. Netlify reads the build and publish settings from `netlify.toml`.
2. In the Netlify site's environment variables, set `NODE_ENV=production`, `NODE_VERSION=24`, `AWS_LAMBDA_JS_RUNTIME=nodejs24.x`, `DATABASE_URL`, `ADMIN_API_TOKEN`, and `RATE_LIMIT_SECRET`. For `DATABASE_URL`, select the Supabase **Transaction pooler** URI in the project's Connect dialog; do not use a direct or session connection for serverless requests. The URI contains the database password, so enter it only in Netlify's private environment settings. The repository's `.nvmrc` also pins build and function bundling to Node 24.
3. Generate different random values of at least 32 characters for `ADMIN_API_TOKEN` and `RATE_LIMIT_SECRET`. Save the admin token privately; you need it to unlock `/review.html`. Do not commit or share either value.
4. Wait for the deploy, then test `/api/barbers`, `Contact.html`, and `/review.html`. Netlify's free plan and Supabase's free project may have limits or pause after inactivity; this is intended for a low-traffic trial, not an uptime guarantee.

The app creates its Postgres tables on first function invocation. In Postgres mode, optional barber photos are stored as data URLs in the database, so they persist across function invocations. Optional Wave and Stripe configuration can also be set in Netlify environment variables; set `PUBLIC_URL` to the final `https://...netlify.app` address before enabling Stripe.

## API

- `GET /api/barbers` returns public barber profiles, rating summaries, and follower counts.
- `POST /api/barbers` creates a private pending profile with a required contact phone, account email, password, and optional validated profile photo.
- `GET /api/barbers/{id}/portfolio` returns the public profile and portfolio posts.
- `POST /api/barbers/{id}/follow` toggles a follow using a browser-generated random key; only its hash is stored.
- `POST /api/barber/login`, `POST /api/barber/logout`, and `GET /api/barber/session` manage approved barber sessions.
- `GET /api/barber/posts`, `POST /api/barber/posts`, and `DELETE /api/barber/posts/{id}` manage the signed-in barber's portfolio.
- `GET /api/admin/barbers` lists every profile; `POST /api/admin/barbers/{id}/verification` updates contact-check status; `DELETE /api/admin/barbers/{id}` removes a profile and its dependent content. All are protected by `ADMIN_API_TOKEN`.
- `POST /api/feedback` submits private developer feedback with optional name/email and a required message.
- `GET /api/admin/feedback` and `POST /api/admin/feedback/{id}/decision` are protected by `ADMIN_API_TOKEN`; decisions use `{"status":"reviewed"}` or `{"status":"new"}`.
- `GET /api/admin/barbers/pending` and `POST /api/admin/barbers/{id}/decision` are protected by `ADMIN_API_TOKEN` for manual review.
- `GET /api/reviews?barberId=1` returns reviews for a barber.
- `POST /api/reviews` adds a review with `barberId`, `rating` (1–5), and optional `name` and `text`.
- `GET /api/payment-options` returns configured public payment methods and Wave recipient details.
- `POST /api/donations/wave` creates a pending local Wave transfer; `POST /api/donations/wave/confirm` submits its Wave transaction ID for manual review.
- `POST /api/donations/stripe` initializes USD Stripe Checkout; a signed webhook confirms successful payment.
- `GET /api/admin/donations/pending` and `POST /api/admin/donations/{id}/decision` let an authorized admin review Wave transfer claims.
- `GET /api/donations/summary` returns totals for confirmed GMD and USD donations only.
- `POST /api/webhooks/stripe` accepts signed Stripe Checkout completion webhooks.

Requests and responses use JSON. The app includes basic input validation, limits request bodies, and uses parameterized SQL.

## Before public launch

This starter runs as one local Node process. A domain alone does not host a database or backend; deploy the Node server to a host that supports Node.js 24, persist the SQLite `data` and `uploads` directories (or move to managed storage for multi-instance hosting), and configure HTTPS. Public launch also needs barber account authentication and ownership controls, abuse reporting, privacy/retention choices, backups, and production monitoring. Rate limiting and manual review reduce abuse but do not independently verify a barber's identity or business.
