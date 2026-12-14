# Stripe Integration — Phase 1: Core Infrastructure

## Overview

Lay the groundwork for DevStash Pro billing ($8/month or $72/year) without changing what users see. This phase adds the billing feature flag, the usage-limits module, the Stripe client and helpers, and keeps `isPro` in the session. Nothing here calls Stripe over the network or needs the Stripe CLI; everything is covered by unit tests. Webhooks, checkout, gating and UI come in Phase 2.

Reference: `docs/stripe-integration-plan.md` (§4.3, §4.4, §4.7, §5.1, §5.2, §5.8, §6.1–6.3, §6.10).

## Requirements

### Billing flag (`src/lib/features.ts`)

- Add `isBillingEnabled()` reading `BILLING_ENABLED`, following `isEmailVerificationEnabled()`: unset → on in production, off in development; otherwise `"true"` (case-insensitive) enables it
- Add `isProUser(user: { isPro: boolean })`: `true` when billing is disabled, otherwise `user.isPro`
- This replaces the `NODE_ENV === "development"` sketch in the project overview, so the gates can be tested locally with `BILLING_ENABLED=true`

### Usage-limits module (`src/lib/usage-limits.ts`)

The plan calls this `src/lib/plan.ts`; it is named `usage-limits.ts` here.

- Constants `FREE_ITEM_LIMIT = 50` and `FREE_COLLECTION_LIMIT = 3`
- Upgrade messages `UPGRADE_ITEMS_MESSAGE`, `UPGRADE_COLLECTIONS_MESSAGE` and `UPGRADE_FILES_MESSAGE`, built from the constants
- `getUserPlan(userId)` wrapped in React `cache()`: reads `isPro` from the database (not the session) and returns `{ isPro }` passed through `isProUser()`; a missing user is Free
- `canCreateItem(userId)` and `canCreateCollection(userId)`: Pro returns `true` without counting; Free counts with `prisma.item.count` / `prisma.collection.count` scoped by `userId` and allows creation while the count is below the limit
- `getUsage(userId)` returning `{ items, collections }` counts for the settings page in Phase 2
- Build the "50 items" / "3 collections" text in `FREE_PLAN_FEATURES` (`src/components/homepage/content.ts`) from the constants so the homepage and enforcement cannot drift
- Nothing calls these yet; enforcement is wired in Phase 2

### Stripe client and helpers (`src/lib/stripe.ts`)

- `npm install stripe` (server SDK only; no `@stripe/stripe-js`)
- `getStripe()` builds the client lazily on first use and throws when `STRIPE_SECRET_KEY` is unset, like `src/lib/r2.ts`, so importing the module never needs the env; leave `apiVersion` unset
- `BillingInterval = "monthly" | "yearly"` and `priceIdFor(interval)` reading `STRIPE_PRICE_ID_MONTHLY` / `STRIPE_PRICE_ID_YEARLY`, throwing when missing
- `isProStatus(status)`: `active`, `trialing` and `past_due` are Pro; every other status is not
- `stripeId(value)`: returns the id from a `string | { id } | null | undefined` Stripe field

### Billing data access (`src/lib/db/users.ts`)

- `getBillingUser(userId)` returning `{ isPro, stripeCustomerId, stripeSubscriptionId }` or `null`, selecting only those fields

### Session sync

- `src/auth.ts`: add a `callbacks` block that spreads `authConfig.callbacks` and overrides `jwt` and `session`
  - `jwt` sets `token.id` from `user` as today, then re-reads `isPro` from the database whenever `token.id` is set
  - `session` copies `token.id` and sets `session.user.isPro = token.isPro === true`
- `src/auth.config.ts` is **not** changed, so the middleware (`src/proxy.ts`) stays free of Prisma
- `src/types/next-auth.d.ts`: add `isPro: boolean` to `Session.user` and `id?` / `isPro?` to `JWT` (`next-auth/jwt`)
- `session.user.isPro` is for display only; enforcement uses `getUserPlan()`

### Environment variables

- `.env.example` (and `.env` / `.env.production`, kept in parity): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY`, plus `BILLING_ENABLED` with a comment like `EMAIL_VERIFICATION_ENABLED`'s
- Remove `STRIPE_PUBLISHABLE_KEY` from the uncommitted `.env.example` change (hosted Checkout does not need it)
- Update the env block in `context/project-overview.md` §12 to these names and replace the `isProUser` sketch with the flag

### No migration

`isPro`, `stripeCustomerId` and `stripeSubscriptionId` already exist on `User`. Do not change the schema.

## Unit Tests

| File | Covers |
|---|---|
| `src/lib/usage-limits.test.ts` | Pro → `canCreateItem` / `canCreateCollection` return `true` with no count query; Free at 49 / 50 / 51 items and 2 / 3 / 4 collections; billing disabled → Pro; missing user → Free; counts scoped by `userId`; `getUsage` returns both counts; messages contain the limits; `FREE_PLAN_FEATURES` text matches the constants |
| `src/lib/features.test.ts` | `isBillingEnabled` defaults in production and development, explicit `"true"` / `"TRUE"` / `"false"`; `isProUser` with billing on and off |
| `src/lib/stripe.test.ts` | `isProStatus` for every subscription status; `priceIdFor` for both intervals and the missing-env throw; `stripeId` for string, object, `null` and `undefined`; `getStripe` throws without a key and returns the same instance on repeat calls |
| `src/lib/db/users.test.ts` | `getBillingUser` selects only the billing fields and returns `null` for a missing user |

- Mock `@/lib/prisma` and stub env with `vi.stubEnv()`, as in existing suites
- Mutation-check: removing the Pro short-circuit, changing `<` to `<=` in a limit check, and dropping `userId` from a count query should each fail a test

## Verification

- `npm run test`, `npm run lint` and `npm run build` pass
- With billing unset in development, the app behaves exactly as before
- Flip `isPro` for the demo user on the **development** branch and reload: `session.user.isPro` follows it on the next request (check via a temporary log or the profile page, then remove)
