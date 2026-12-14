# Stripe Integration — Phase 2: Integration & UI

## Overview

Connect DevStash Pro to Stripe: webhooks keep `isPro` in sync, users subscribe through hosted Checkout and manage their plan in the Customer Portal, the free-tier limits and Pro-only file uploads are enforced, and a Billing section appears on `/settings`. Builds on Phase 1 (`src/lib/usage-limits.ts`, `src/lib/stripe.ts`, `isBillingEnabled()`, `getBillingUser()`, session `isPro`). End-to-end testing needs a Stripe test-mode account and the Stripe CLI.

Reference: `docs/stripe-integration-plan.md` (§2, §4.1, §4.2, §4.5, §4.6, §5.3–5.7, §6.4–6.9, §7, §8).

## Prerequisites (Stripe test mode)

- Product "DevStash Pro" with two recurring prices: $8.00 USD monthly and $72.00 USD yearly; ids in `STRIPE_PRICE_ID_MONTHLY` / `STRIPE_PRICE_ID_YEARLY`
- Secret key (`sk_test_…`) in `STRIPE_SECRET_KEY`
- Customer Portal configured: update payment method, view invoices, cancel at period end, switch between the two prices, return URL `<app URL>/settings`
- Stripe CLI: `stripe login`, then `stripe listen --forward-to localhost:3000/api/webhooks/stripe`; put the printed `whsec_…` in `STRIPE_WEBHOOK_SECRET`
- `BILLING_ENABLED=true` in `.env` for testing

## Requirements

### Webhooks

- `src/lib/billing.ts` holds the event logic so it is unit-testable; the route stays a thin shell
  - `syncSubscription(subscription)`: `updateMany` by `stripeCustomerId`, setting `isPro` from `isProStatus()` and `stripeSubscriptionId` (null when `canceled`); an unknown customer updates nothing
  - `handleCheckoutCompleted(session)`: user from `client_reference_id` (fallback `metadata.userId`); store `stripeCustomerId`, re-retrieve the subscription, then sync; missing ids write nothing
  - `handleStripeEvent(event)`: `checkout.session.completed`; `customer.subscription.created` / `updated` (re-retrieve the subscription instead of trusting the payload); `customer.subscription.deleted`; `invoice.payment_failed` (log only); ignore everything else
  - `syncCheckoutSession(userId, sessionId)`: retrieve the Checkout session and sync only when `client_reference_id` matches the user and `status === "complete"`
- `src/app/api/webhooks/stripe/route.ts`: no `auth()`; read the raw body with `request.text()`; verify with `constructEvent` → 400 on a missing or bad signature; 200 on success; 500 on a handler error so Stripe retries
- Handlers set state derived from Stripe rather than toggling, so replayed or reordered events are safe
- Do not read `current_period_end` from the subscription or `invoice.subscription` (moved in API `2025-03-31.basil`)

### Checkout and portal (`src/actions/billing.ts`)

- `createCheckoutSession({ interval })`: `auth()` → Zod (`"monthly" | "yearly"`) → load the user → reject if already Pro → hosted Checkout (`mode: "subscription"`) with `client_reference_id` and `metadata.userId` from the **session**, `subscription_data.metadata.userId`, existing `customer` or `customer_email`, `allow_promotion_codes`, success URL `/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}`, cancel URL `/settings?checkout=cancelled` → `{ url }`
- `createPortalSession()`: requires a `stripeCustomerId`; return URL `/settings` → `{ url }`
- Both return `ActionResult`, build URLs with `getBaseUrl()`, and log + return a generic error on failure
- DB reads go through `src/lib/db/users.ts`

### Feature gating (server is the boundary)

- `createItem` (`src/actions/items.ts`): after Zod, reject with `UPGRADE_ITEMS_MESSAGE` when `canCreateItem()` is false; after the type is resolved, reject FILE-category types with `UPGRADE_FILES_MESSAGE` for Free users
- `createCollection` (`src/actions/collections.ts`): reject with `UPGRADE_COLLECTIONS_MESSAGE` when `canCreateCollection()` is false
- `POST /api/upload`: 403 with `UPGRADE_FILES_MESSAGE` for Free users, right after the session check and before reading the body
- Only creation is gated. Do **not** gate `updateItem`, deletes or `/api/items/[id]/file`: downgraded users keep, edit, delete and download what they have

### Account deletion

- `POST /api/auth/delete-account`: before deleting the user, cancel `stripeSubscriptionId` in Stripe; ignore `resource_missing`, fail the delete on any other error

### Settings UI

- `src/app/settings/page.tsx`: Billing section between Editor and Account; read `checkout` / `session_id` from `searchParams` and run `syncCheckoutSession` (in try/catch) before loading `getBillingUser`, the Stripe subscription for Pro users (interval, `items.data[0].current_period_end`, `cancel_at_period_end`) and `getUsage` in parallel; subtitle "Customize the code editor, manage billing and your account."
- `src/components/settings/BillingCard.tsx` (client):
  - Free: "Free plan" with usage ("12 / 50 items, 2 / 3 collections"), monthly/yearly toggle using the homepage price constants ($8/month, $72/year, "Save 25%"), **Upgrade to Pro** → `createCheckoutSession` → `window.location.assign`
  - Pro: plan and interval with "Renews on …" or "Cancels on …", **Manage billing** → `createPortalSession`
  - Billing disabled: "All features are unlocked in development", no buttons
  - Buttons show a pending state and cannot be double-clicked
  - Toast once for `?checkout=success` and `?checkout=cancelled`, following `SignInForm`'s query-param toasts
  - Errors show in a Sonner toast

### Pro UI hints (convenience only)

- `PlanProvider` context in `DashboardShell` (like `EditorPreferencesProvider`), fed by `getUserPlan()` from the shell layouts
- `TypeChips` / `CreateItemDialog`: FILE chips disabled for Free users with a lock and "Pro" label linking to `/settings`
- `/items/files` and `/items/images`: hide the New button for Free users and show an upgrade prompt above existing files
- `Sidebar`: `PRO` badge on FILE types only for Free users
- Optional: Free / Pro label and usage on `/profile`

### Docs

- `context/project-overview.md`: move `/api/webhooks/stripe` out of "Planned"; note billing lives on `/settings` (not `/settings/billing`)

## Unit Tests

| File | Covers |
|---|---|
| `src/lib/billing.test.ts` | Stripe mocked: checkout links customer then syncs; missing `client_reference_id` writes nothing; `updated` re-retrieves; `deleted` → `isPro: false` and null subscription id; `past_due` keeps Pro; unknown events ignored; `syncCheckoutSession` refuses another user's and incomplete sessions |
| `src/actions/billing.test.ts` | Unauthenticated; invalid interval; already Pro; existing customer reused vs `customer_email`; `client_reference_id` comes from the session, not the input; portal without a customer id |
| `src/actions/items.test.ts` | Item limit reached → error and no create query; FILE type rejected for Free; Pro bypasses both |
| `src/actions/collections.test.ts` | Collection limit reached → error and no create query; Pro bypasses |

Mutation-check: dropping the `client_reference_id` check in `syncCheckoutSession`, taking the user id from the input, and removing either limit check should each fail a test.

## Verification (Stripe CLI running, `BILLING_ENABLED=true`)

Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 9995` declines, `4000 0025 0000 3155` needs 3-D Secure.

- Free user sees "Free plan" and usage on `/settings`
- Upgrade monthly → pay with 4242 → back on `/settings` as Pro with a toast; development branch shows `isPro`, customer and subscription ids
- Webhook log shows 200s; `stripe events resend <id>` leaves the row unchanged
- Yearly on a second account shows "Yearly" and the right renewal date
- Declined card and cancelled Checkout leave the user Free
- Portal: switch monthly ↔ yearly, then cancel → "Cancels on …", still Pro
- `stripe trigger customer.subscription.deleted` (or cancel immediately in the Dashboard) → Free after reload
- Re-subscribing reuses the same `stripeCustomerId`
- Unsigned `curl -X POST /api/webhooks/stripe -d '{}'` → 400
- Another user's `session_id` in the success URL changes nothing
- Gating: 50 items / 3 collections → upgrade toast, nothing written; FILE chips locked; direct `/api/upload` → 403; crafted `createItem` with a FILE type id rejected; existing files still download
- Deleting a Pro account cancels the subscription in Stripe and the later webhook does not error
- Billing card at 1440px and 375px with no horizontal overflow
- `BILLING_ENABLED` unset → everyone is Pro, no billing buttons
