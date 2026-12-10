# Vehicle options update
Every leg now offers Auto (default), Bus and Bike taxi. Selecting a vehicle recalculates later arrivals. Each leg retains separate editable travel estimates in the local draft. Existing travel estimates migrate to Auto.
Auto uses a road-driving estimate when available. Bus and bike-taxi timings require supplied estimates; these are not live schedules or availability. Example 20/30/10 values are not hard-coded across all trips.
No SQL migration is required. Vehicle preferences persist on this device; cloud share pages do not yet display them.

# Updated: illustrated Erode map
The live Leaflet tile map has been replaced on /plan by a bundled SVG district illustration with eight large clickable landmarks from your supplied SQL. It has grey land, white illustrative streets, green areas, a blue illustrative river and coloured pins, following your reference.

Click a point, then Add to plan. Stops are numbered and connected in selection order. The first arrival is 10:00 AM; stay and travel durations update subsequent arrivals automatically. Without published coordinates, enter YOUR travel minutes in the planner. These values are labelled Your estimate; they are not invented road timings. Published coordinates enable OSRM estimates again.

Reference landmarks remain selectable even while database details are unavailable. No private/unpublished database rows are read. These minimal names/categories come from your supplied reference; live details, prices and verified status still require Supabase. Drafts persist on the device. Cloud saving requires the relevant places to be published and configured.

The district outline is sourced from https://geo-soi.iudx.io/collections/district_boundaries/items/ERODE?f=json . Roads, river and marker positions are illustrative, not navigation data. Connecting lines show stop order, not actual roads. No online map tiles are required.

Test: node --import tsx scripts/test-static-map.tsx

---

# Nambikkai â€” Erode
React + TypeScript + Vite + Supabase. Illustrated clickable Erode map on the left; automatic itinerary on the right. Mobile uses a bottom sheet. Green, cream and gold styling follows your screenshot.

## Run
Use Node 22 or later:
```sh
npm install
npm run dev
```
The supplied project URL and publishable key are already in .env. No secret keys are included.

## IMPORTANT: fix your existing Supabase database
Your project URL and publishable key were tested successfully. The database currently rejects reads with PostgreSQL error 42501: permission denied for table places. Other requested tables also returned permission errors.

In Supabase SQL Editor, run these NEW files in order:
1. supabase/migrations/004_app_features.sql
2. supabase/migrations/005_owner_pins.sql
3. supabase/migrations/006_commerce.sql
4. supabase/migrations/007_workflow_refinements.sql

Do not rerun 001 or 002 on your existing project. Your original 001â€“003 files are preserved. The new grants retain RLS; they do not publish hidden places or give browsers service-role access.

## Make Erode markers appear
Your supplied seed contains 8 places, all unpublished with no coordinates. The site deliberately does not invent locations or publish them.
1. Create your account through /login and confirm your email.
2. In Supabase SQL Editor, promote YOUR account (replace the email):
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL');
```
3. Sign out and back in. Open /admin.
4. Enter checked latitude/longitude for each Erode place; review notes and select Published.
5. Open /plan. The places now appear as clickable markers.

The current map is the static district illustration described above. All reference landmarks are Erode-only.

## Automatic planning
Click a marker â†’ View details or Add to plan.
The first stop starts at 10:00 AM by default. Every later arrival is calculated automatically:
previous arrival + planned visit duration + OSRM road travel time.
Example: 10:00 AM + 30-minute visit + 25-minute drive = 10:55 AM.
Change start time, stay duration, or stop order to update the schedule. No Update button is required.
Visit duration defaults to an editable 30-minute preference, not a claimed attraction duration.
Select custom start/end points on the map when needed. Costs use only admin-entered travel_rates.
If OSRM fails, distance is labelled as a straight-line estimate; arrival times remain unknown instead of invented.
Guest plans persist locally. Saving requires login and produces an unguessable share link containing only public trip details.

## Auth and deployment
Set Supabase Auth Site URL and redirect URLs for localhost and your deployed origin.
Set VITE_PUBLIC_BASE_URL to your deployed URL before generating permanent QR codes.
Netlify and Vercel SPA routing configuration is included.

## Edge Functions
Install the Supabase CLI, sign in, and link your project:
```sh
supabase login
supabase link --project-ref zhlxjjgwpminkxeshano
supabase functions deploy
```
Set secrets in Supabase Dashboard â†’ Edge Functions â†’ Secrets, following supabase/functions/.env.example.
The deployed Supabase runtime supplies SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never put service-role keys in .env frontend variables.
Set ALLOWED_ORIGINS to your frontend origins, including http://127.0.0.1:5173 if used locally.
Set a long random PIN_SIGNING_SECRET. Admin /admin/qr creates/reset PINs; first use requires a new PIN. Five wrong attempts lock editing for 15 minutes. Tokens expire after 30 minutes.
Shop PIN editors can change products/prices; admin can review and restore content from edit history.

## Payments and hub
Only Razorpay TEST keys are accepted. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET and explicit SHIPPING_FEE_INR/HANDLING_FEE_INR.
Configure the webhook URL:
https://zhlxjjgwpminkxeshano.supabase.co/functions/v1/razorpay-webhook
Subscribe to payment.captured and order.paid; enable automatic capture in Razorpay.
Payments are checked server-side against stored order totals, signatures and provider capture status.
Checkout currently accepts Indian addresses. International courier quotes, live payments, automatic refunds and automatic reservation expiry remain deployment extensions.
Inventory is reserved when an order is created. Abandoned provider orders require manual reconciliation before releasing inventory. Do not blindly release a reservation that could still receive payment.
Hub staff need profiles.role = hub_staff AND a matching hub_members row. The hub records purchase/QC, packs, ships and settles payouts through restricted RPCs.

## Assistant
Set LLM_PROVIDER to gemini or grok, LLM_API_KEY and a currently supported LLM_MODEL. The assistant uses six read-only database/routing tools and durable rate limits. Voice support depends on the browser/device.
Verify provider availability and billing in your account. No provider credential or real payment was available during development.

## Validation
```sh
npm run build
node scripts/test-database.mjs
npx tsx scripts/test-routing.ts
npx tsx scripts/test-planner.ts
```
Database checks run in isolated PGlite/PostgreSQL, never your live database. They exercise customer, seller, admin, hub and anonymous permissions, PIN lockouts, sharing, payment idempotency and fulfilment.
Edge Functions were type-checked with Deno. Desktop/mobile layouts and Tamil switching were inspected in the browser.
Live marker loading, authenticated flows, payments and AI need the database migration/secrets setup above before end-to-end verification.

## Seed source
scripts/data/erode-data.json was reconstructed from your supplied 003_seed_erode.sql before any test fixtures were added. It is never imported by the browser.
npm run seed is a dry run. A fresh database can use npm run seed -- --apply with server-only environment variables. Existing records are preserved.

## References
Supabase publishable keys and RLS: https://supabase.com/docs/guides/api-keys
Razorpay integration: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/
OSM tiles: https://operations.osmfoundation.org/policies/tiles/
For production traffic, provision a tile/routing service suitable for your usage; the current OSRM endpoint is a public demo.
