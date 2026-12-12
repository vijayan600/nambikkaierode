# Style and demo image update

Use this updated frontend and preserve your existing local env files. Sign-in gates, owner email login, customer popups, navbar account buttons and admin forms/tabs have responsive styling.

After migrations 011 and 012, run `013_demo_shop_images.sql` in Supabase SQL Editor. It adds one themed illustration for each of the 16 demo shops only when that shop has no photos. Existing owner photos are preserved. It also allows the bundled illustration paths to remain when an owner edits their shop.

The 16 SVG assets live in `public/demo-shops/`; the corresponding shop image URLs/titles live in Supabase `seller_details.images`. Deploy the assets with the frontend. Do not copy shop records into frontend components. Real owner photo uploads/URLs remain separate HTTPS images.

Restart `npm run dev` or redeploy hosting, then refresh the browser. No new Edge Function deployment is needed for this style/image update. Earlier Razorpay deployment instructions still apply if payment setup has not been completed.
