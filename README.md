> Latest update: see [mobile, Google login and admin email setup](SETUP-MOBILE-GOOGLE-NOTIFICATIONS.md). Apply migration 015 after 014; 016 enables optional automatic email dispatch after service setup.

# Place experiences update
See [SETUP-EXPERIENCES.md](SETUP-EXPERIENCES.md) for the new place guides, carousel photos, real shop registration, owner access, reviews and Razorpay setup. Apply the two separately delivered SQL updates 008 and 009 before using these pages. Content is fetched from Supabase, not bundled in React.

# Travel details update
Each arrow between consecutive places contains Auto (default), Bus and Bike taxi cards showing demo minutes and INR cost. Switching a vehicle immediately updates subsequent arrivals and the detailed totals: travel, visits, overall duration and selected travel cost. Four stops create three travel legs, unless a separate starting/final place is selected.

Demo model only: reference-place distances are synthetic scenario inputs in `src/lib/transport.ts`, not measured Erode routes. Auto: 30 km/h and INR 30 + 18/km. Bus: 25 km/h + 8 minutes waiting and INR 10 + 2.5/km per passenger. Bike taxi: 40 km/h + 2 minutes pickup and INR 20 + 10/km per booking. Times round up; costs round to whole INR. These are not verified fares, bus routes, service availability or live schedules. No distance means unknown, never a free journey. Entry tickets, food and shopping are excluded.

Existing manual time overrides stay in the local draft. Clear a manual time to restore the demo calculation. No database migration is needed for this update. Vehicle choices persist on this device; cloud share pages do not yet show vehicle preferences.

The assistant now falls back to a clearly labelled basic local helper if the AI endpoint fails. It can list reference places and summarize the current itinerary and demo totals; it is not generative AI. For real AI, deploy `supabase/functions/assistant-chat` and configure the server-only LLM secrets described below. Never put an LLM key in VITE variables.

Checks: `npm run typecheck`, `node --import tsx scripts/test-travel-details.ts`, `node --import tsx scripts/test-static-map.tsx`, `npm run build`.

# Updated: illustrated Erode map
The live Leaflet tile map has been replaced on /plan by a bundled SVG district illustration with eight large clickable landmarks from your supplied SQL. It has grey land, white illustrative streets, green areas, a blue illustrative river and coloured pins, following your reference.

Click a point, then Add to plan. Stops are numbered and connected in selection order. The first arrival is 10:00 AM; stay and travel durations update subsequent arrivals automatically. The eight reference landmarks have user-approved demo travel estimates. You can override travel minutes per vehicle. Published coordinates allow OSRM distance lookup, but vehicle times and fares remain demo estimates.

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

## Database managed in Supabase
You confirmed that all seven SQL setup files have been applied in Supabase. Local SQL migrations, the seed JSON, the seed uploader and the migration-dependent database test have been removed at your request. This checkout connects to the existing Supabase project; it cannot recreate a fresh database by itself. Manage database records and schema in Supabase.

The Supabase client, public queries and Edge Functions remain required application code. RLS still applies to frontend requests. Static map artwork/landmark labels, approved demo transport estimates and browser itinerary drafts remain UI features, not a local database mirror.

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
Razorpay defaults to test mode. Explicit RAZORPAY_MODE=live with matching live keys enables real payments. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET and explicit SHIPPING_FEE_INR/HANDLING_FEE_INR.
Configure the webhook URL:
https://zhlxjjgwpminkxeshano.supabase.co/functions/v1/razorpay-webhook
Subscribe to payment.captured and order.paid; enable automatic capture in Razorpay.
Payments are checked server-side against stored order totals, signatures and provider capture status.
Checkout currently accepts Indian addresses. International courier quotes, automatic refunds and automatic reservation expiry remain deployment extensions.
Inventory is reserved when an order is created. Abandoned provider orders require manual reconciliation before releasing inventory. Do not blindly release a reservation that could still receive payment.
Hub staff need profiles.role = hub_staff AND a matching hub_members row. The hub records purchase/QC, packs, ships and settles payouts through restricted RPCs.

## Assistant
Set LLM_PROVIDER to gemini or grok, LLM_API_KEY and a currently supported LLM_MODEL. The assistant uses six read-only database/routing tools and durable rate limits. Voice support depends on the browser/device.
Verify provider availability and billing in your account. No provider credential or real payment was available during development.

## Validation
```sh
npm run build
npx tsx scripts/test-routing.ts
npx tsx scripts/test-planner.ts
```
Edge Functions were type-checked with Deno. Desktop/mobile layouts and Tamil switching were inspected in the browser.
Authenticated flows, payments and AI still need their respective server secrets and deployed Edge Functions for end-to-end verification.

## References
Supabase publishable keys and RLS: https://supabase.com/docs/guides/api-keys
Razorpay integration: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/
OSM tiles: https://operations.osmfoundation.org/policies/tiles/
For production traffic, provision a tile/routing service suitable for your usage; the current OSRM endpoint is a public demo.
