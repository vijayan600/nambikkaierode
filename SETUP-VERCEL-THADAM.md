# THADAM on Vercel

Select the folder containing this application's package.json as the Vercel Root Directory. If the extracted repository has a nambikkai subfolder, choose that folder. Framework: Vite. Build command: npm run build. Output: dist.

In Vercel project -> Settings -> Environment Variables, add these for Production and any Preview deployments you use:

```dotenv
VITE_SUPABASE_URL=https://zhlxjjgwpminkxeshano.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_HXZkPuv3jFUKlxrV6LI93A_0ZvsggAD
```

These are public browser connection settings, not admin secrets. VITE_SUPPORT_WHATSAPP is optional; leave it blank if unused. VITE_PUBLIC_BASE_URL is no longer required: QR and share links use the active browser origin. Redeploy after adding/changing Vercel variables.

In Supabase Authentication -> URL Configuration, set Site URL to your actual production URL (for example https://your-site.vercel.app) and add https://your-site.vercel.app/account as an allowed redirect URL. Keep Confirm email OFF for the existing username/customer and admin-approved owner workflow.

In Supabase Edge Functions -> Secrets, set ALLOWED_ORIGINS to include your exact production origin (no trailing slash), for example:

ALLOWED_ORIGINS=https://your-site.vercel.app,http://localhost:5173,http://127.0.0.1:5173

Keep Razorpay secrets, webhook secret, LLM key, PIN signing secret and service-role credentials out of VITE_ variables. Razorpay and assistant functions run on Supabase; setting their secrets only in Vercel will not configure them. Follow SETUP-RAZORPAY.md for payment secrets/deployment. Add actual preview origins if testing payment/AI on preview deployments.

Run 014_thadam_brand.sql after 013 to rename existing database demo descriptions/photo credits and the default hub label. It preserves data identities and owner edits other than old brand text. Internal customer login identifiers and local storage keys retain their original names so existing accounts and saved settings keep working.

Redeploy assistant-chat to apply the new assistant brand:

npx supabase functions deploy assistant-chat --project-ref zhlxjjgwpminkxeshano

Frontend title, navbar, auth screens, place guides, shop verification labels, payment window display name and demo illustration branding now show THADAM. This changes the site's display brand, not your Razorpay merchant account name.

Official references:
https://vercel.com/docs/environment-variables/managing-environment-variables
https://supabase.com/docs/guides/auth/redirect-urls
