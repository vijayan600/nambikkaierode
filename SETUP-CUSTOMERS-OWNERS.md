# Customer planning, owner assignment and demo shops

This update supersedes the earlier all-accounts-need-approval workflow.

## Apply in this order

1. Ensure migrations 008, 009 and 010 have already run. Then run `011_customer_owner_workflow.sql` and `012_demo_place_shops.sql` in Supabase SQL Editor, in that order. Do not rerun older migrations after these.
2. Keep Authentication -> Sign In / Providers -> Email -> Confirm email OFF. This is a one-time setting. Owner approval is performed in the website admin panel. New customers are immediately approved automatically.
3. Redeploy the changed payment functions before publishing the demo shops on a site with live payments:

```powershell
npx supabase functions deploy create-order --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy verify-payment --project-ref zhlxjjgwpminkxeshano
```

Keep `RAZORPAY_MODE=test` and test keys for demo purchases. The updated create-order function refuses demo products in live mode. Do not enable live payments with an older create-order deployment.
4. Preserve the frontend `.env` and deploy/restart the updated frontend. For local development run `npm run dev` from the nambikkai folder. No service-role key goes in the frontend.

## Admin and shop owner workflow

- Owner registers at `/login?owner=1` with their email/password. Only owner registrations appear in Admin -> accounts and require approval.
- Admin approves the owner, opens `/admin/content`, and chooses **Shop owner email**, **Place page**, and **Shop on this place page**. Choose one of the two demo shops, or create an empty shop slot. No shop name/address is required from the admin.
- Assigning an occupied shop transfers that shop to the selected approved owner. Its old owner loses edit access. Assignment does not promote anyone to admin.
- On the place page, choose the particular shop's **Owner login**. Only that shop's assigned owner (or an admin) gets the editor. An account can browse public shops, but cannot edit a different shop. Owners cannot move their shop to another place themselves.
- The owner fills business name, description, address, hours, photos, products, price and stock. New empty shops remain pending until the admin publishes/verifies them in Admin -> sellers. Demo shop slots are already visible and always labelled demo.

## Customer workflow

- Browsing the map, place guides, shops and products needs no account.
- Clicking **Add to plan** opens a small Log in / Create account popup only if signed out. It asks for a unique username (Your name) and password. Names use 3–30 letters, numbers or underscores, case-insensitive.
- Customer accounts do not wait for admin approval. After login, the selected place is added automatically. Plan edits, selected vehicles, durations and route settings auto-save in `trip_drafts` under the signed-in user's ID. The same draft returns after login on another device. Wait for “Plan saved to your account” before closing the page.
- `/account` has **Continue my automatically saved plan**. Save trip in the planner still creates an explicit shareable itinerary; autosaving does not create repeated share links.
- Continue to checkout opens the same customer login popup if signed out. Create account for an order also collects full name, street, city, state, six-digit PIN code and phone. Existing customers fill/update delivery details in checkout. The address is stored privately in `customer_addresses` and copied to the order by the server.
- Username-only customer auth is backed by Supabase Auth using an internal reserved-domain identifier. The identifier is not a deliverable email address; email-based password recovery is unavailable for these accounts. Users should retain their username/password. Owners/admins still use real email credentials.
- Plan storage is per account. Simultaneous editing from multiple devices uses the last saved draft.

## Demo content

012 adds 16 clearly marked illustrative shops: two for each of the eight Erode reference places, with two sample products each (32 total). Supplies/textiles/snacks are themed to the corresponding place. These are not claims about real businesses, real stock, verified owners or customer reviews. No fictional reviews or owner accounts are seeded. Demo content lives in Supabase SQL, not frontend arrays. Rerunning the seed preserves edits.

## Validation

Production TypeScript/Vite build, create-order Deno typecheck, isolated PostgreSQL-compatible migration/RLS tests, and mocked UI flow tests cover username login, add-stop continuation, per-account autosave/restore, order address signup, owner approval/assignment, wrong-shop denial, reassignment protection, and repeatable demo seeds. No hosted Supabase changes or real payment transactions were performed by these local checks.
