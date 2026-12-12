# Razorpay setup

The screenshot error “Failed to send a request to the Edge Function” means the browser did not obtain a response from the payment backend. It does not establish that the Razorpay credentials are wrong. The create-order function must be deployed and reachable, and its allowed origins must include your website.

## 1. Put test keys in the server env file

Edit `supabase/functions/.env.razorpay`. If missing, copy `.env.razorpay.example` to `.env.razorpay`. Fill:

```dotenv
RAZORPAY_MODE=test
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET=YOUR_SEPARATE_LONG_RANDOM_SECRET
SHIPPING_FEE_INR=0
HANDLING_FEE_INR=0
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Use keys from the same Razorpay test account. Webhook secret is a different random string you choose (24+ characters); enter the same string in the Razorpay webhook settings. Zero shipping/handling fees are demo defaults. Add your exact hosted origin to ALLOWED_ORIGINS when deploying. No trailing slash. Never use VITE_ for secret keys, and never paste keys in chat.

The root frontend `.env` still holds only your public Supabase configuration. A local env file is not automatically uploaded to hosted Supabase functions.

## 2. Upload secrets and deploy

From the nambikkai project folder in VS Code PowerShell:

```powershell
npx supabase login
powershell -ExecutionPolicy Bypass -File .\scripts\Setup-Razorpay.ps1
```

The script validates the local file, uploads only payment secrets and deploys create-order, verify-payment and razorpay-webhook. It does not upload PIN or AI settings. The project config disables gateway JWT checks because create-order and verify-payment validate the logged-in user's token internally; webhook validates its HMAC signature.

Manual equivalent:

```powershell
npx supabase secrets set --env-file supabase/functions/.env.razorpay --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy create-order --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy verify-payment --project-ref zhlxjjgwpminkxeshano
npx supabase functions deploy razorpay-webhook --project-ref zhlxjjgwpminkxeshano
```

Supabase injects SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in deployed functions. Do not copy the service-role key into the frontend.

## 3. Configure Razorpay webhook

In your Razorpay dashboard's webhook settings, add:

`https://zhlxjjgwpminkxeshano.supabase.co/functions/v1/razorpay-webhook`

Use the same RAZORPAY_WEBHOOK_SECRET from your server env file. Enable `payment.captured` and `order.paid`. Configure automatic payment capture for this integration. Signature verification and captured status are checked before an order becomes paid.

## 4. Test

Use the updated frontend (`npm run dev`, or redeploy hosting), log in, add a demo product, fill the address and click **Continue to Razorpay**. It opens checkout with the server-created order and amount. Use Razorpay test mode. Demo listings are refused in live mode. On payment-window dismissal you can reopen the same order; payment is never marked successful from a browser callback alone.

If the backend cannot be reached, confirm the three functions appear under Supabase -> Edge Functions, check create-order logs, and inspect the browser Network request/preflight for `/functions/v1/create-order`. Verify the actual browser origin matches ALLOWED_ORIGINS and the project URL resolves from your computer. Changing only Vite `.env` cannot fix an undeployed hosted function.

No real Razorpay credentials or remote deployment were used in the local tests. The UI test mocks Razorpay and the backend; complete a test-mode payment after entering your keys.

Official references: https://supabase.com/docs/guides/functions/secrets and https://supabase.com/docs/guides/functions/deploy
