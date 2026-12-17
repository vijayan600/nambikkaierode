## In-app driving directions

Run 017_navigation_pins.sql once in Supabase SQL Editor if the eight places lack coordinates. It fills only completely empty pairs and keeps current visibility. In Admin > Places check each approximate pin against the actual public entrance before relying on it. Places must be published for public users to fetch their coordinates. No new environment variables or Edge Functions are needed.

Deploy the updated frontend. Add stops in order, open the trip on the planner map and tap Track me. Allow location. Navigation starts at the first planned stop from current GPS, then advances in order. A separate published final destination is included on the planner map. Two fixes within 100 metres, accuracy 50 metres or better, 5–30 seconds apart trigger arrival. Use I’ve arrived for weak GPS or approximate pins. Previous undoes a transition. Full screen fills the browser viewport. Keep the tracker open, as closing it, changing the plan or refreshing resets progress. The last arrival ends GPS tracking. Full route fits the journey, Follow me focuses on your GPS position. Drag to pan. The route checks for at least 50 metres of movement every 20 seconds. Refresh route requests a fresh estimate. No live traffic, spoken turns or background navigation. Stop tracking clears GPS state. End route keeps local tracking open.

# THADAM mobile, Google login and admin emails

## What changed

- Compact district map keeps the Erode boundary proportions. Numbered touch targets and a place list work on small screens. Selecting a place opens a visible action card without scrolling to the bottom of the map. Positions and route lines remain illustrative, not road navigation.
- Phone layouts, admin section sidebar/navigation, owner cards and form spacing.
- Customer signup uses email/password. Existing username customers can still log in with their old username; their saved data is preserved. Do not create a new account expecting the old account's trips to transfer.
- Google buttons on customer, owner and admin login. Google never grants admin rights. New owner Google registrations request admin approval; approval alone does not grant access to any shop. Admin must still assign each shop.
- Track me starts only on click and permission. The built-in Tamil Nadu overview loads while waiting for GPS. After a fix, choose Street map for local detail. If street tiles fail, the overview remains available. It stops on page hide, close or Stop tracking. No GPS history is written to Supabase. Street view loads OpenStreetMap tiles. Show route sends current and destination coordinates to the public OSRM demo server, with updates after movement. For production use a hosted or self-managed routing service with sufficient capacity. HTTPS or localhost is required; reliable locked-phone background tracking needs a native app.
- Private notification queue for new owner requests and server-confirmed paid orders. Email recipient: cgrevathi96@gmail.com. Pending/unpaid checkouts do not send order emails. No past events are backfilled.

## 1. Database and website

Run **015_email_google_notifications.sql** in the correct Supabase project's SQL Editor after 014. Do not rerun older 010/011 after 015 because they replace authentication functions.

Deploy the updated website to Vercel. Keep the same VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. None of the email secrets below belong in Vercel VITE variables.

## 2. Google login

1. In Google Cloud, configure your OAuth consent screen and create an OAuth client of type Web application.
2. Authorized JavaScript origins: your actual HTTPS Vercel website origin and http://localhost:5173 for local development.
3. Authorized redirect URI (Google Cloud):
   `https://zhlxjjgwpminkxeshano.supabase.co/auth/v1/callback`
4. Supabase > Authentication > Sign In / Providers > Google: enable Google and save that Google client ID and secret.
5. Supabase > Authentication > URL Configuration: Site URL = your actual production website origin. Add `https://YOUR-ACTUAL-DOMAIN/auth/callback` and `http://localhost:5173/auth/callback` to Redirect URLs. Replace YOUR-ACTUAL-DOMAIN; do not paste it literally.
6. If Google's consent app is in Testing, add the test Google accounts or publish the OAuth app as appropriate.
7. Test customer Google login, then select Shop owner login > Create an account > Continue with Google to request owner access. Existing customers who request owner access will need admin approval before using their account again. Admin reviews the pending owner in Admin > Owner approvals and assigns a shop in Stories & shop assignments. An existing admin must sign in with the Google account matching its existing admin email; a new Google account is only a customer.

Email/password signup follows your existing Supabase email-confirmation setting. For the requested immediate customer registration and website-admin owner approval flow, configure Confirm email OFF. Email ownership is then not verified for password signup. Google still verifies its own account. No RLS or shop ownership restrictions should be disabled.

Official setup: https://supabase.com/docs/guides/auth/social-sign-in/auth-google

## 3. Email service secrets

Create a Resend account, verify a sending domain you own, and create a sending API key. Use an address on that verified domain as NOTIFICATION_FROM_EMAIL. Your recipient Gmail address is not automatically a verified sender. Resend's sandbox sender has recipient restrictions.

Supabase > Edge Functions > Secrets: add each key and value separately.

Key:
```text
ADMIN_NOTIFICATION_EMAIL
```
Value:
```text
cgrevathi96@gmail.com
```

Key:
```text
RESEND_API_KEY
```
Value: your Resend API key (starts with re_).

Key:
```text
NOTIFICATION_FROM_EMAIL
```
Value: `THADAM <notifications@YOUR-VERIFIED-DOMAIN>` — replace with your verified sender.

Key:
```text
NOTIFICATION_DISPATCH_SECRET
```
Value: a new random secret of at least 32 characters. Generate in a password manager. Keep it out of frontend files and chat.

Keep ALLOWED_ORIGINS set to your real Vercel origin plus any localhost origins you use, separated by commas. Existing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase; do not copy service-role keys into the frontend.

## 4. Deploy the new Edge Function

In VS Code terminal, open the app folder containing package.json and supabase/config.toml. Your existing six functions stay in place. Add this seventh function:

```powershell
npx.cmd supabase@2 login
npx.cmd supabase@2 functions deploy notify-admin --project-ref zhlxjjgwpminkxeshano --use-api
```

config.toml disables the gateway JWT check for this function because the scheduled request uses a shared secret. The function itself requires either that dispatch secret or a validated, approved admin JWT. Never remove that handler authentication.

## 5. Automatic delivery every minute

1. In Supabase Vault, add secret name `thadam_notification_dispatch_secret`. Value must exactly match NOTIFICATION_DISPATCH_SECRET above. Edge Function secrets and Vault are separate stores.
2. Run **016_schedule_admin_notifications.sql**. This enables pg_cron/pg_net and schedules a request every minute. Existing job with the same name is replaced safely on rerun.
3. New events queue in the database. The dispatcher sends up to 10 per run, retries failures after five minutes, and stops after five attempts. The app shows delivery status under Admin > Email notifications. Email sent means the provider accepted it, not that the inbox received it; check spam/provider logs if necessary.
4. For an immediate check, create a test owner registration, then click **Send queued notifications** as admin. This sends real queued email to the recipient above. Verify the inbox.
5. Complete a Razorpay TEST payment to check the paid-order email. Do not mark real orders paid with SQL.
6. For persistent failed rows, fix the service configuration, inspect the provider's logs, then use SQL Editor to reset only the affected row's attempts to 0 and locked_until to null. Avoid resetting already sent rows.

To stop scheduled delivery:
```sql
select cron.unschedule('thadam-admin-email');
```

Sources: https://resend.com/docs/api-reference/emails/send-email and https://supabase.com/docs/guides/functions/schedule-functions

## Verification and remaining setup

Local production build and database authorization/queue tests were run. Customer planning/auth tests cover saved-trip isolation and wrong-owner denial. GPS lifecycle is tested with mocked location events. Browser preview could not connect from this environment, so actual phone visual review is still required. No migration, OAuth credentials, real email, or GPS permission was applied remotely by this update. Test those after the setup above.
