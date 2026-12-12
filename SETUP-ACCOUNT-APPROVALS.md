# Website admin account approvals

New signup -> pending approval -> website admin approves -> account workspace access.
Public visitors can browse without registering. Approval does not give admin rights or assign a shop.

## Deploy in this order

1. Back up your database, then run `010_account_approvals.sql` in Supabase SQL Editor after 008 and 009. Run this migration only once during setup (it is safe to rerun). Existing admin profiles remain approved. All other existing accounts start pending; new signups always start pending.
2. In Supabase Authentication -> Sign In / Providers -> Email, turn **Confirm email OFF** and save. Keep email/password sign-in enabled. This is a one-time project configuration; owners never need to open Supabase. https://supabase.com/docs/guides/auth/general-configuration
3. Deploy the updated frontend (or restart `npm run dev` locally). Keep your existing frontend `.env`. No service-role key belongs in frontend code.
4. Redeploy payment functions because their shared account check changed:

```powershell
npx supabase functions deploy create-order --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy verify-payment --project-ref zhlxjjgwpminkxeshano
```

The SQL also protects order creation before the functions are redeployed. Payment webhooks can still reconcile already-paid orders.

## Admin and owner steps

1. New owner registers with their own email and password. Registration opens the waiting-for-approval screen; there is no signup email verification when Confirm email is OFF.
2. Existing admin signs in, opens `/admin`, then **accounts**. Requests refresh every 15 seconds; Refresh accounts is also available.
3. Check the person's identity/contact separately, then click **Approve account** (or Reject account). With email confirmation off, an entered email is not proof that the person owns that inbox. Never assign an existing shop just because the email matches.
4. Open **Place stories, shops & reviews** and assign the approved owner email to the correct shop. Shop verification in the sellers tab remains separate.
5. Owner clicks **Check approval status** or waits up to 15 seconds, then opens `/seller` or the shop page's Owner login button. They can edit only shops assigned to them.

Previously created accounts that still say `Email not confirmed` may need a one-time Auth admin confirmation; disabling confirmation does not necessarily repair existing unconfirmed accounts. Do not delete a linked user to recreate it. New registrations after this setup use website approval only.

## Checks performed locally

Production build; PostgreSQL-compatible isolated tests for migration reruns, automatic pending requests, admin-only account list/review, prevention of self-approval and role escalation, pending shop/trip write denial, approved owner access, revocation and public browsing; UI approval guard tests. No live Supabase settings or data were changed by these checks.
