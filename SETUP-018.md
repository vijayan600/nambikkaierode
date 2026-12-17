# THADAM cart and shop update

For the Supabase project with migrations 001 through 017, run 018_private_cart_shops.sql once in SQL Editor before deploying this frontend. Existing Vercel environment variables stay the same. No Edge Function deployment is required for this update.

## Admin and owner

1. Approve the owner request under Admin → Owner approvals.
2. Open Stories & shop assignments. Choose the approved email and place. Use the existing shop slot when available. Only create an empty slot when the owner has no listing.
3. For an owner with multiple existing assignments, remove the incorrect assignments here. Access stays locked until only one remains. Removing an assignment keeps the listing and its products. Use Shop reviews to suspend a listing if it should disappear.
4. The owner uses Owner login in the navigation bar, then My shop → Fill shop details & products. Shop PIN edits are disabled. Place editor PINs are unchanged.
5. A new pending shop needs a real business name. Review the details and click Approve & publish under Shop assignments. Subsequent edits to verified shops appear on their assigned place page when reopened or refreshed. Public shop pages and the marketplace remain available to visitors. Only the assigned owner and admins can edit.

## Cart checks

A guest cart is scoped to the browser tab and merges at sign-in. The legacy shared cart is discarded because ownership cannot be established. Account carts are stored in user_carts with row-level security. Wait for saving to finish, sign out, and check a second account. Return to the first account and check the quantities. Simultaneous edits in multiple tabs use the last successful save.
