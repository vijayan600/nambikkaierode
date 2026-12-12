# Place pages, shops and payments

## Apply the two NEW SQL files
The original seven SQL files remain removed from this project. Run the separate delivery files in Supabase SQL Editor:
1. 008_place_experiences.sql — content tables, review moderation, owner authorization functions.
2. 009_erode_place_guides.sql — eight place guides and 16 credited photo URLs.

Run them in order. Stop on an error. Both scripts were tested against the existing seven migrations in an isolated database, including reruns. They have NOT been applied to your live project by this update.

009 explicitly publishes the eight named reference places. It does not invent coordinates, opening hours, tickets, shops, product prices or reviews. Existing guide edits are preserved on rerun. Use the admin editor for later changes. Content SQL lives outside the application folder and is never bundled in the frontend.

## Start
Open this project folder in VS Code:
```sh
npm install
npm run dev
```
The existing public Supabase URL/key in .env remain valid. Reload the website after applying the SQL. Click any map point → View details. Each guide has a carousel, activities, guidelines, linked shops and reviews.

Guides use district tourism facts with separately written visit suggestions; photos come from Wikimedia Commons with creator/licence/source links. Photo files are remote; Supabase stores URLs and credits. You may replace them with your own Supabase Storage public URLs in the admin editor. Keep attribution when reusing the supplied licensed photos.

## Admin content
Use your existing admin account → /admin → Place stories, shops & reviews.
- Edit every guide's intro, carousel captions/photos, sections and guidelines.
- Create real shops under the relevant place.
- Ask each owner to create and confirm an account via /login.
- Assign the owner's registered email and place to the shop.
- In /admin → sellers, review the shop and mark it verified after checking its details.

Only verified shops linked through place_id appear on place pages. No fake shops/reviews were added.

If you have no admin account, register your own account first, then use Supabase SQL Editor:
```sql
update public.profiles set role='admin'
where id=(select id from auth.users where email='YOUR_ADMIN_EMAIL');
```
Sign out and sign in again. Do not make shop owners admins.

## Owner editing
Open /s/SHOP-SLUG → Owner login → sign in with the assigned account.
The workspace at /s/SHOP-SLUG/manage edits shop story, hours, contact, photo URLs, product description, price, stock and availability.
An unrelated account cannot edit the shop. Database authorization enforces this independently of the page.
Existing PIN-based editors remain available at their existing edit routes and place editor controls.

## Reviews
Signed-in visitors can submit one review per place/shop. Reviews stay pending until an admin publishes them in /admin/content. Ratings use published reviews only. Empty review sections do not show an invented score.

## Razorpay configuration
The browser receives only the public Razorpay key ID from the server-created order. NEVER put the secret key or webhook secret into a VITE variable.

Copy supabase/functions/.env.example to supabase/functions/.env and fill the relevant server variables, or set them directly in Supabase → Edge Functions → Secrets:
- RAZORPAY_MODE=test (default; use live only with activated live credentials)
- RAZORPAY_KEY_ID=rzp_test_...
- RAZORPAY_KEY_SECRET=your matching secret
- RAZORPAY_WEBHOOK_SECRET=your configured webhook signing secret
- SHIPPING_FEE_INR=your real shipping charge
- HANDLING_FEE_INR=your real handling charge
- ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173 plus your actual hosted origin

The server-only .env is gitignored. To upload it:
```sh
npx supabase login
npx supabase secrets set --env-file supabase/functions/.env --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy create-order --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy verify-payment --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy razorpay-webhook --project-ref zhlxjjgwpminkxeshano
```

In Razorpay, configure webhook:
https://zhlxjjgwpminkxeshano.supabase.co/functions/v1/razorpay-webhook
Use payment.captured and order.paid events and the same webhook secret. Ensure your payment capture configuration matches the integration.

Customer flow: verified shop → product → add to cart → sign in → delivery address → calculate total → Razorpay. The server calculates prices, reserves stock, creates the payment order and checks payment signatures and captured amount. Payment keys, actual charges, webhook delivery and fulfilment have NOT been tested against your live account.

To enable real payments later, set RAZORPAY_MODE=live with matching rzp_live_ keys and live webhook configuration. The checkout clearly shows LIVE MODE before payment. Do a Razorpay test-mode purchase first.

## Checks performed
- Production TypeScript/Vite build.
- Eight detail routes, carousel navigation, add-to-plan without coordinates, owner link and wrong-owner access.
- Isolated database authorization: guides, review moderation, owner edits and admin assignment.
- Payment server type checks and mocked test/live configuration checks.
- Desktop browser inspection using temporary database fixtures, not the live Supabase project.
