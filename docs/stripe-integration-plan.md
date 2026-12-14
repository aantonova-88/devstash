# Stripe Integration Plan — DevStash Pro

> Subscription billing for DevStash Pro: **$8/month** or **$72/year**.
> Generated from `context/research/stripe-integration-research.md`. Documentation only; nothing here is built yet.

---

## Table of Contents

1. [Current State Analysis](#1-current-state-analysis)
2. [Feature Gating Analysis](#2-feature-gating-analysis)
3. [API & Webhook Patterns](#3-api--webhook-patterns)
4. [Design Decisions](#4-design-decisions)
5. [Files to Create](#5-files-to-create)
6. [Files to Modify](#6-files-to-modify)
7. [Stripe Dashboard Setup](#7-stripe-dashboard-setup)
8. [Testing Checklist](#8-testing-checklist)
9. [Implementation Order](#9-implementation-order)
10. [Open Questions & Risks](#10-open-questions--risks)

---

## 1. Current State Analysis

### 1.1 User model

`prisma/schema.prisma` already has every billing column the plan needs, so **no migration is needed**:

```prisma
model User {
  ...
  isPro                Boolean   @default(false)
  stripeCustomerId     String?   @unique
  stripeSubscriptionId String?   @unique
  ...
}
```

- `isPro` is never read or written anywhere in `src/` today. The only "Pro" in the app is a hard-coded `PRO` badge on FILE types in the sidebar (`src/components/layout/Sidebar.tsx:381`), which is based on the type's category and not on the user.
- No column holds the subscription status, interval or renewal date. The plan below keeps it that way: `isPro` comes from the subscription status, and the settings page reads the interval and renewal date from Stripe when it needs them. See [§10](#10-open-questions--risks) for the case for adding columns later.
- The `@unique` constraints on both Stripe ids mean one customer and one subscription per user, which matches a single Pro plan.

### 1.2 NextAuth configuration

The config is split in two:

| File | Runs in | Contents |
|---|---|---|
| `src/auth.config.ts` | `src/proxy.ts` (middleware) and `auth.ts` | providers (placeholder `authorize`), `session: { strategy: "jwt" }`, `jwt` / `session` / `authorized` callbacks |
| `src/auth.ts` | server only | `PrismaAdapter(prisma)`, the real Credentials `authorize` with bcrypt, rate limiting and the email-verification check |

Callbacks today (`src/auth.config.ts:26-33`):

```ts
jwt({ token, user }) {
  if (user) token.id = user.id
  return token
},
session({ session, token }) {
  if (token.id) session.user.id = token.id as string
  return session
},
```

Things that affect this plan:

- **The token key is `token.id`, not `token.sub`.** The note in the research prompt uses `token.sub`; the code below uses `token.id` to match.
- **`auth.config.ts` must stay free of Prisma.** It is imported by `src/proxy.ts`, and the comment in that file ("needs bcrypt, can't run in edge") shows the split exists to keep server-only code out of the middleware. The DB-syncing `jwt` callback therefore goes in `auth.ts`, overriding the one from `authConfig`. The middleware keeps the cheap callback, which is fine: it only checks whether a user is signed in.
- `src/proxy.ts`'s matcher excludes `/api`, so a webhook at `/api/webhooks/stripe` will not pass through the auth middleware. No change needed there.
- `src/types/next-auth.d.ts` augments `Session.user` with `id` only. It needs `isPro` on `Session.user` and on `JWT`.

### 1.3 How user data is accessed

- **Server components and layouts** call `auth()`, redirect when `session?.user?.id` is missing, then call `src/lib/db/*` functions scoped to `session.user.id`. The six shell layouts (`dashboard`, `items`, `collections`, `profile`, `settings`, `favorites`) each fetch the sidebar data in parallel and pass `user={session.user}` to `DashboardShell`.
- **Server actions** (`src/actions/items.ts`, `collections.ts`, `editor-preferences.ts`) start with `auth()`, return `{ success: false, error: "Not authenticated" }` without an id, then Zod → query → `revalidatePath` → `ActionResult<T>`.
- **API routes** (`src/app/api/**/route.ts`) call `auth()` and return `NextResponse.json({ error }, { status })`.
- **Client components** get user data as props from the server, or through React contexts set up in `DashboardShell` (`CollectionOptionsProvider`, `EditorPreferencesProvider`). Nothing uses `useSession()` except the `signOut()` call after deleting an account. There is no `SessionProvider` usage that needs `isPro`.
- `getProfileUser(userId)` in `src/lib/db/users.ts` is the pattern for reading user fields without leaking sensitive ones (it strips the password hash).

### 1.4 Existing payment-related code

| What | Where | State |
|---|---|---|
| Stripe SDK | `package.json` | **Not installed** |
| Stripe env vars | `.env.example` (uncommitted change) | `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY` |
| Stripe env vars | `context/project-overview.md` | Different names: `STRIPE_PRO_MONTHLY_PRICE_ID`, `STRIPE_PRO_YEARLY_PRICE_ID`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — **these two lists need reconciling** (see [§4.7](#47-environment-variables)) |
| Prices | `src/components/homepage/content.ts:113` | `PRO_PRICE = { monthly: 8, yearly: 72 }`, `YEARLY_SAVING_PERCENT` computed from it |
| Plan features | `src/components/homepage/content.ts:119-133` | `FREE_PLAN_FEATURES` ("50 items", "3 collections", …), `PRO_PLAN_FEATURES` |
| Pricing CTAs | `src/components/homepage/Pricing.tsx` | Both "Get Started" and "Go Pro" link to `/register` |
| Pro gate helper | `src/lib/features.ts` | Only `isEmailVerificationEnabled()`. `isProUser()` is documented as planned but does not exist |
| Webhook route | — | Not built. `/api/webhooks/stripe` and `/settings/billing` are listed as planned in the overview |

---

## 2. Feature Gating Analysis

### 2.1 Free tier limits

From `context/project-overview.md` §8 and §12: **50 items** and **3 collections**. Neither is enforced anywhere, and multiple feature histories record this as a known gap ("the free-tier `FREE_ITEM_LIMIT = 50` is still unenforced", "the free-tier 3-collection limit is unenforced since `isProUser()` does not exist").

### 2.2 Where counts are checked, or should be

| Check | Location | Notes |
|---|---|---|
| Item limit | `createItem` in `src/actions/items.ts:130` | Add after `auth()` and Zod parsing, before the type lookup. Count with `prisma.item.count({ where: { userId } })` |
| Collection limit | `createCollection` in `src/actions/collections.ts:39` | Same position. `getCollectionStats(userId)` in `src/lib/db/collections.ts:117` already counts collections, but also counts favorites, so a dedicated count is cheaper |
| Usage display | `/profile` (`getProfileStats`) already shows total items and collections | Can show "12 / 50 items" for free users |

Only *creation* is gated. A user who downgrades with 80 items keeps all 80 and can edit and delete them; they just cannot create more until they are under the limit. That avoids destroying or locking data when a card fails.

The check is count-then-create, so two simultaneous creates at 49 items could both pass and leave 51. That is acceptable for a soft product limit and not worth a transaction or lock.

### 2.3 Pro-only features

| Feature | Exists? | Where to gate |
|---|---|---|
| File & image uploads | **Yes** | `POST /api/upload` (`src/app/api/upload/route.ts`) — reject with 403 before reading the body; `createItem` — reject FILE-category types; `CreateItemDialog` / `TypeChips` — show FILE chips as locked; `/items/files` and `/items/images` pages — hide the "New file/image" button and show an upgrade prompt |
| Viewing existing files | Yes (`/api/items/[id]/file`) | **Do not gate.** A downgraded user must still be able to download what they uploaded |
| Custom item types | No ("coming later") | Gate when built |
| AI features (tag, summarize, explain, optimize) | No | Gate when built; the helper below is ready for them |
| Export (JSON / ZIP) | No | Gate when built |

The server is the boundary. Hiding chips and buttons in the UI is a convenience; `createItem` and `/api/upload` must check on their own, just as `createItem` already re-resolves the type rather than trusting the client.

### 2.4 Settings page structure

`src/app/settings/page.tsx` is a server component with two sections:

```
Settings
├── Editor   → <EditorPreferencesCard />
└── Account  → <ChangePasswordCard /> (if hasPassword), <DeleteAccountCard />
```

A **Billing** section fits between Editor and Account, built on the same pattern: a server-rendered section header and a card component in `src/components/settings/`. The overview lists `/settings/billing` as a planned route; a section on `/settings` is simpler and matches how preferences were added. The plan uses the section and leaves a separate route for later if billing grows (invoices, payment history).

---

## 3. API & Webhook Patterns

### 3.1 API routes

- One `route.ts` per endpoint under `src/app/api/`, exporting `GET` / `POST`.
- `auth()` first; `NextResponse.json({ error: "Unauthorized" }, { status: 401 })` without a session.
- Body parsing guarded: `await request.json().catch(() => ({}))`, then `typeof` checks or Zod.
- The whole handler is wrapped in `try/catch`, logging `console.error("<action> failed", err)` (lowercase, from the Audit Low-Risk Cleanups slice) and returning a generic 500.
- Rate limiting via `checkRateLimit(limiter, key)` from `src/lib/rate-limit.ts` on auth endpoints only.

The webhook route differs from these in three ways: it has no session (it is authenticated by the Stripe signature), it must read the **raw** body with `request.text()` because `constructEvent` fails on re-serialized JSON, and it must return 2xx quickly for events it ignores.

### 3.2 Server action errors

```ts
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }
```

Defined in `src/actions/items.ts` and reused by `collections.ts`. Every action is `try { auth → Zod → query → revalidate → success } catch { console.error; return generic error }`. Client components show `error` in a Sonner toast. The limit errors below use this same shape, so the existing create forms will toast them with no UI change.

### 3.3 Environment variables

- Server-only, read straight from `process.env` where used.
- Optional services fail open or degrade when unset (Upstash rate limiting returns `ALLOW`; `getBaseUrl` throws only in production).
- Feature flags are env-driven with environment-dependent defaults (`isEmailVerificationEnabled()`: on in production, off in development unless set).
- Clients are built lazily so importing a module does not require the env (`src/lib/r2.ts` builds its S3 client on first use). The Stripe client should do the same, which also keeps `src/lib` modules importable in Vitest.
- Every variable is listed in `.env.example`; `.env`, `.env.production` and `.env.example` are kept in parity (checked by `/cleanup`).

---

## 4. Design Decisions

### 4.1 Hosted Checkout and Customer Portal

Use **Stripe Checkout** (hosted, `mode: "subscription"`) to subscribe and the **Customer Portal** for everything after that: switching monthly/yearly, updating the card, cancelling, invoices. No Stripe.js, Elements or card form in the app, so no publishable key is needed and PCI scope stays minimal.

### 4.2 Webhooks are the source of truth

`isPro` is written by the webhook handler only (plus one optional immediate sync on the checkout success redirect, [§5.6](#56-checkout-success-sync)). The redirect back from Checkout is not proof of payment.

Events to handle:

| Event | Action |
|---|---|
| `checkout.session.completed` | Link `stripeCustomerId` + `stripeSubscriptionId` to the user (found via `client_reference_id` / `metadata.userId`), then sync from the subscription |
| `customer.subscription.created` / `updated` | Sync `isPro` from `subscription.status` |
| `customer.subscription.deleted` | `isPro = false`, clear `stripeSubscriptionId` |
| `invoice.payment_failed` | Log only for now. Stripe moves the subscription to `past_due`, which arrives as `customer.subscription.updated` |

**Status mapping:** `active` and `trialing` → Pro. `past_due` → **Pro** (Stripe is still retrying; cutting access on the first failed renewal is harsh; Stripe will cancel after the retry schedule, firing `deleted`). `canceled`, `unpaid`, `incomplete`, `incomplete_expired`, `paused` → not Pro.

**Idempotency:** each handler sets state derived from the subscription object rather than toggling it, so a replayed or reordered event writes the same result. To guard against an older event arriving after a newer one, `subscription.updated` / `created` re-retrieve the subscription from Stripe instead of trusting the event payload. That is one extra API call per event and removes ordering problems entirely.

**API version note:** since Stripe API `2025-03-31.basil`, `current_period_end` lives on subscription *items* rather than the subscription, and `invoice.subscription` moved to `invoice.parent.subscription_details.subscription`. The plan avoids both fields in the webhook. The billing card reads `subscription.items.data[0].current_period_end`.

### 4.3 Session sync (the `jwt` workaround)

As the research prompt notes, `trigger === "update"` does not reliably pick up a webhook's change to `isPro`. Instead the `jwt` callback in **`auth.ts`** re-reads `isPro` from the database whenever it runs:

```ts
async jwt({ token, user }) {
  if (user) token.id = user.id
  if (token.id) {
    const dbUser = await prisma.user.findUnique({
      where: { id: token.id as string },
      select: { isPro: true },
    })
    token.isPro = dbUser?.isPro ?? false
  }
  return token
},
```

A reload after Checkout is then enough for the session to show Pro.

Cost: one indexed primary-key lookup per `auth()` call. A page render calls `auth()` in both the layout and the page, so that is about two small queries per request. Acceptable now; if it shows up in profiling, wrap a `getUserPlan(userId)` in React `cache()` and call it from the callback.

**`session.user.isPro` is for display only.** Server actions and routes that enforce a limit should call `getUserPlan(userId)` (a direct DB read) rather than trust the session, so enforcement never depends on how the JWT was refreshed.

### 4.4 The Pro gate helper

The overview sketches `isProUser()` returning `true` whenever `NODE_ENV === "development"`. That makes the gates impossible to test locally, which is exactly what the Stripe work needs. Follow the `isEmailVerificationEnabled()` pattern instead:

```ts
// src/lib/features.ts
/** When false, every user is treated as Pro. Defaults: on in production, off in development. */
export function isBillingEnabled(): boolean {
  const raw = process.env.BILLING_ENABLED
  if (raw === undefined) return process.env.NODE_ENV === "production"
  return raw.toLowerCase() === "true"
}

export function isProUser(user: { isPro: boolean }): boolean {
  return !isBillingEnabled() || user.isPro
}
```

Development keeps "everyone is Pro" by default, which the spec asks for, and `BILLING_ENABLED=true` in `.env` turns on real gating for testing.

### 4.5 Checkout and portal as server actions

Both return a URL that the client navigates to with `window.location.assign(url)`. This follows the coding standards (server actions for simple mutations) and the existing `ActionResult` shape. The webhook is the only new API route, because it needs an HTTP endpoint and a raw body.

### 4.6 Account deletion

`POST /api/auth/delete-account` currently deletes the `User` row only. With billing, a Pro user who deletes their account would keep being charged. The route must cancel the subscription (`stripe.subscriptions.cancel`) before deleting the user, and fail the delete if the cancel fails with anything other than "already cancelled / not found".

### 4.7 Environment variables

Two lists disagree today. Recommended final set (server-only; no `NEXT_PUBLIC_` key, since Checkout is hosted):

```env
# Stripe
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
STRIPE_PRICE_ID_MONTHLY=""
STRIPE_PRICE_ID_YEARLY=""

# Feature flags
# When unset: on in production, off in development (everyone is Pro).
BILLING_ENABLED=""
```

This keeps the names already in the uncommitted `.env.example` and drops `STRIPE_PUBLISHABLE_KEY` (unused with hosted Checkout). `context/project-overview.md` §12 should be updated to match.

---

## 5. Files to Create

### 5.1 `src/lib/stripe.ts` — client and pure helpers

```ts
import Stripe from "stripe"

let client: Stripe | null = null

/** Built on first use so importing this module never requires the env. */
export function getStripe(): Stripe {
  if (client) return client
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")
  // apiVersion left unset: the SDK pins the version it was built against.
  client = new Stripe(key)
  return client
}

export type BillingInterval = "monthly" | "yearly"

export function priceIdFor(interval: BillingInterval): string {
  const id =
    interval === "monthly"
      ? process.env.STRIPE_PRICE_ID_MONTHLY
      : process.env.STRIPE_PRICE_ID_YEARLY
  if (!id) throw new Error(`Stripe price id for ${interval} is not set`)
  return id
}

const PRO_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set([
  "active",
  "trialing",
  "past_due",
])

export function isProStatus(status: Stripe.Subscription.Status): boolean {
  return PRO_STATUSES.has(status)
}

/** Stripe fields are `string | Stripe.X | null`; return the id either way. */
export function stripeId(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null
  return typeof value === "string" ? value : value.id
}
```

### 5.2 `src/lib/plan.ts` — limits and checks

```ts
import { cache } from "react"
import { prisma } from "@/lib/prisma"
import { isProUser } from "@/lib/features"

export const FREE_ITEM_LIMIT = 50
export const FREE_COLLECTION_LIMIT = 3

export const UPGRADE_ITEMS_MESSAGE =
  `Free accounts can store ${FREE_ITEM_LIMIT} items. Upgrade to Pro for unlimited items.`
export const UPGRADE_COLLECTIONS_MESSAGE =
  `Free accounts can have ${FREE_COLLECTION_LIMIT} collections. Upgrade to Pro for unlimited collections.`
export const UPGRADE_FILES_MESSAGE = "File and image uploads are a Pro feature."

/** The user's effective plan, read from the database (not the session). */
export const getUserPlan = cache(async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isPro: true },
  })
  return { isPro: isProUser({ isPro: user?.isPro ?? false }) }
})

export async function canCreateItem(userId: string): Promise<boolean> {
  if ((await getUserPlan(userId)).isPro) return true
  return (await prisma.item.count({ where: { userId } })) < FREE_ITEM_LIMIT
}

export async function canCreateCollection(userId: string): Promise<boolean> {
  if ((await getUserPlan(userId)).isPro) return true
  return (await prisma.collection.count({ where: { userId } })) < FREE_COLLECTION_LIMIT
}
```

`FREE_PLAN_FEATURES` in `src/components/homepage/content.ts` should build "50 items" / "3 collections" from these constants so the homepage and the enforcement cannot drift.

### 5.3 `src/lib/billing.ts` — webhook logic (testable)

Route handlers are outside the Vitest scope, so the event handling lives in `src/lib` and the route stays a thin shell.

```ts
import type Stripe from "stripe"
import { prisma } from "@/lib/prisma"
import { getStripe, isProStatus, stripeId } from "@/lib/stripe"

/** Write isPro + ids from a subscription, finding the user by customer id. */
export async function syncSubscription(subscription: Stripe.Subscription): Promise<void> {
  const customerId = stripeId(subscription.customer)
  if (!customerId) return

  const active = isProStatus(subscription.status)
  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: {
      isPro: active,
      stripeSubscriptionId: subscription.status === "canceled" ? null : subscription.id,
    },
  })
}

/** Link the Stripe customer to the user who started Checkout, then sync. */
export async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  const userId = session.client_reference_id ?? session.metadata?.userId
  const customerId = stripeId(session.customer)
  const subscriptionId = stripeId(session.subscription)
  if (!userId || !customerId || !subscriptionId) return

  await prisma.user.update({
    where: { id: userId },
    data: { stripeCustomerId: customerId },
  })
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId)
  await syncSubscription(subscription)
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object)
      return
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      // Re-retrieve so a late, out-of-order event cannot write stale state.
      const fresh = await getStripe().subscriptions.retrieve(event.data.object.id)
      await syncSubscription(fresh)
      return
    }
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object)
      return
    case "invoice.payment_failed":
      console.warn("stripe invoice payment failed", event.data.object.id)
      return
    default:
      return
  }
}
```

`updateMany` is used with `stripeCustomerId` so a subscription event for an unknown customer (for example a deleted account, or a test-mode customer created from the Dashboard) updates nothing instead of throwing.

### 5.4 `src/app/api/webhooks/stripe/route.ts`

```ts
import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { getStripe } from "@/lib/stripe"
import { handleStripeEvent } from "@/lib/billing"

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature")
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!signature || !secret) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 })
  }

  // The raw body is required: a re-serialized JSON body fails verification.
  const body = await request.text()

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret)
  } catch (err) {
    console.error("stripe webhook signature failed", err)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  try {
    await handleStripeEvent(event)
    return NextResponse.json({ received: true })
  } catch (err) {
    // 500 makes Stripe retry, which is what we want for a DB blip.
    console.error("stripe webhook failed", event.type, event.id, err)
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 })
  }
}
```

No `auth()` here, and no change to `src/proxy.ts` (its matcher already skips `/api`).

### 5.5 `src/actions/billing.ts`

```ts
"use server"

import { z } from "zod"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { getBaseUrl } from "@/lib/verification"
import { getStripe, priceIdFor } from "@/lib/stripe"
import type { ActionResult } from "@/actions/items"

const checkoutSchema = z.object({ interval: z.enum(["monthly", "yearly"]) })

/** Start a Checkout session for the signed-in user and return its URL. */
export async function createCheckoutSession(
  input: z.input<typeof checkoutSchema>
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await auth()
    if (!session?.user?.id) return { success: false, error: "Not authenticated" }

    const parsed = checkoutSchema.safeParse(input)
    if (!parsed.success) return { success: false, error: "Choose a billing interval." }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, email: true, isPro: true, stripeCustomerId: true },
    })
    if (!user) return { success: false, error: "Not authenticated" }
    if (user.isPro) return { success: false, error: "You already have Pro." }

    const baseUrl = getBaseUrl()
    const checkout = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceIdFor(parsed.data.interval), quantity: 1 }],
      client_reference_id: user.id,
      metadata: { userId: user.id },
      subscription_data: { metadata: { userId: user.id } },
      // Reuse the customer so a returning subscriber keeps one Stripe customer.
      ...(user.stripeCustomerId
        ? { customer: user.stripeCustomerId }
        : { customer_email: user.email }),
      success_url: `${baseUrl}/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/settings?checkout=cancelled`,
      allow_promotion_codes: true,
    })
    if (!checkout.url) return { success: false, error: "Could not start checkout." }

    return { success: true, data: { url: checkout.url } }
  } catch (err) {
    console.error("createCheckoutSession failed", err)
    return { success: false, error: "Could not start checkout." }
  }
}

/** Open the Stripe Customer Portal for managing or cancelling the plan. */
export async function createPortalSession(): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await auth()
    if (!session?.user?.id) return { success: false, error: "Not authenticated" }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { stripeCustomerId: true },
    })
    if (!user?.stripeCustomerId) {
      return { success: false, error: "No billing account found." }
    }

    const portal = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getBaseUrl()}/settings`,
    })
    return { success: true, data: { url: portal.url } }
  } catch (err) {
    console.error("createPortalSession failed", err)
    return { success: false, error: "Could not open billing." }
  }
}
```

Notes:

- `getBaseUrl()` from `src/lib/verification.ts` is reused for absolute URLs. It already throws in production when `NEXTAUTH_URL` / `AUTH_URL` is unset, so a misconfigured deploy cannot build Stripe redirect URLs from an attacker-controlled `Host`.
- The DB reads belong in `src/lib/db/users.ts` (`getBillingUser(userId)`) to match the data-layer convention; they are inline here for readability.
- `customer_email` is used only for the first checkout; Stripe creates the customer, and the webhook stores its id.

### 5.6 Checkout success sync

The redirect to `/settings?checkout=success` can arrive before the webhook. To avoid a "still Free" flash, the settings page can sync immediately when `session_id` is present:

```ts
// src/lib/billing.ts
/** Sync from a finished Checkout session, if it belongs to this user. */
export async function syncCheckoutSession(userId: string, sessionId: string): Promise<void> {
  const checkout = await getStripe().checkout.sessions.retrieve(sessionId)
  if (checkout.client_reference_id !== userId || checkout.status !== "complete") return
  await handleCheckoutCompleted(checkout)
}
```

Checking `client_reference_id` against the session user stops one user from pasting another user's `session_id` to claim their subscription. Because `syncSubscription` is idempotent, the webhook arriving afterwards writes the same values.

Call it from the settings page (server component) before reading the billing user, wrapped in `try/catch` so a Stripe error does not break the page — the webhook still covers it.

### 5.7 `src/components/settings/BillingCard.tsx`

Client component. Props: `isPro`, `hasBillingAccount`, `interval` (`"monthly" | "yearly" | null`), `renewsAt` (ISO string or null), `cancelAtPeriodEnd`, `usage` (`{ items, collections }`).

- **Free:** "Free plan — 12 / 50 items, 2 / 3 collections", a monthly/yearly toggle (reuse the homepage's price constants: $8/month, $72/year, "Save 25%"), and an **Upgrade to Pro** button calling `createCheckoutSession`, then `window.location.assign(result.data.url)`; error → Sonner toast.
- **Pro:** "Pro — Yearly, renews Dec 9, 2027" (or "Cancels on …" when `cancelAtPeriodEnd`), and **Manage billing** calling `createPortalSession`.
- When billing is disabled (`!isBillingEnabled()`), show "All features are unlocked in development" and no buttons.

Show a success toast once when the URL has `?checkout=success` and a neutral one for `?checkout=cancelled`, following the `SignInForm` pattern for query-param toasts.

### 5.8 `src/lib/db/users.ts` additions

```ts
export interface BillingUser {
  isPro: boolean
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
}

export async function getBillingUser(userId: string): Promise<BillingUser | null>
```

The settings page uses it with `getStripe().subscriptions.retrieve(stripeSubscriptionId)` to get the interval (`items.data[0].price.recurring.interval`), `items.data[0].current_period_end` and `cancel_at_period_end`. That keeps renewal data out of the schema at the cost of one Stripe call per settings visit for Pro users.

### 5.9 Tests

| File | Covers |
|---|---|
| `src/lib/stripe.test.ts` | `isProStatus` for every status; `priceIdFor` both intervals and the missing-env throw (with `vi.stubEnv`); `stripeId` string / object / null; `getStripe` throws without a key |
| `src/lib/plan.test.ts` | Pro → always allowed with no count query; free at 49 / 50 / 51 items and 2 / 3 / 4 collections; billing disabled → Pro; counts scoped by `userId`; constants match `FREE_PLAN_FEATURES` text |
| `src/lib/billing.test.ts` | Stripe client mocked (`vi.mock("@/lib/stripe", …)`): checkout links customer then syncs; missing `client_reference_id` writes nothing; `updated` re-retrieves rather than trusting the payload; `deleted` → `isPro: false` and null subscription id; `past_due` keeps Pro; unknown event types are ignored; `syncCheckoutSession` refuses another user's session and incomplete sessions |
| `src/lib/features.test.ts` | `isBillingEnabled` defaults and explicit values; `isProUser` |
| `src/actions/billing.test.ts` | Unauthenticated; invalid interval; already Pro; existing customer reused vs `customer_email`; `client_reference_id` comes from the session, not the input; portal without a customer id |
| `src/actions/items.test.ts` / `collections.test.ts` | Limit reached → error and no create query; FILE type rejected for free users; Pro bypasses both |

As in earlier slices, mutation-check the security-critical assertions: dropping the `client_reference_id` check in `syncCheckoutSession`, taking the user id from the input, and removing the limit check should each fail a test.

---

## 6. Files to Modify

### 6.1 `src/auth.ts` — DB-synced `jwt` callback

Add a `callbacks` block that overrides `authConfig.callbacks.jwt` and keeps the rest:

```ts
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) token.id = user.id
      // Always re-read isPro so a webhook's change shows up on the next request.
      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { isPro: true },
        })
        token.isPro = dbUser?.isPro ?? false
      }
      return token
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id as string
      session.user.isPro = token.isPro === true
      return session
    },
  },
  providers: [ ... ],
})
```

`src/auth.config.ts` is **not** changed, so the middleware stays Prisma-free.

### 6.2 `src/types/next-auth.d.ts`

```ts
import type { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      isPro: boolean
    } & DefaultSession["user"]
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string
    isPro?: boolean
  }
}
```

### 6.3 `src/lib/features.ts`

Add `isBillingEnabled()` and `isProUser()` as in [§4.4](#44-the-pro-gate-helper).

### 6.4 `src/actions/items.ts` — `createItem`

After Zod parsing:

```ts
if (!(await canCreateItem(session.user.id))) {
  return { success: false, error: UPGRADE_ITEMS_MESSAGE }
}
```

After the type is resolved:

```ts
if (type.category === "FILE" && !(await getUserPlan(session.user.id)).isPro) {
  return { success: false, error: UPGRADE_FILES_MESSAGE }
}
```

`updateItem` is not limited. It cannot change an item's type, so a free user cannot turn a note into a file.

### 6.5 `src/actions/collections.ts` — `createCollection`

```ts
if (!(await canCreateCollection(session.user.id))) {
  return { success: false, error: UPGRADE_COLLECTIONS_MESSAGE }
}
```

### 6.6 `src/app/api/upload/route.ts`

Right after the session check, before the `Content-Length` check and before buffering anything:

```ts
if (!(await getUserPlan(session.user.id)).isPro) {
  return NextResponse.json({ error: UPGRADE_FILES_MESSAGE }, { status: 403 })
}
```

`FileUpload` already shows the server's error text, so the message reaches the user without client changes.

### 6.7 `src/app/api/auth/delete-account/route.ts`

Before `prisma.user.delete`:

```ts
const billing = await getBillingUser(session.user.id)
if (billing?.stripeSubscriptionId) {
  await getStripe().subscriptions.cancel(billing.stripeSubscriptionId).catch((err) => {
    // Already cancelled or missing is fine; anything else must stop the delete.
    if (err?.code !== "resource_missing") throw err
  })
}
```

The later `customer.subscription.deleted` webhook will find no user to update, which `updateMany` handles.

### 6.8 `src/app/settings/page.tsx`

Insert a Billing section between Editor and Account. The page reads `searchParams` for `checkout` / `session_id`, runs `syncCheckoutSession` when present, then loads `getBillingUser`, the Stripe subscription (for Pro users) and the usage counts in parallel, and renders `<BillingCard … />`. Update the subtitle to "Customize the code editor, manage billing and your account."

### 6.9 Pro-only UI hints (convenience; server enforces)

| File | Change |
|---|---|
| `src/components/layout/DashboardShell.tsx` + shell layouts | Pass `isPro` (from `getUserPlan`) through a small `PlanProvider` context, as `EditorPreferencesProvider` does, so client components can read it without prop threading |
| `src/components/items/TypeChips.tsx` / `CreateItemDialog.tsx` | For free users, render FILE chips disabled with a lock and "Pro" label, linking to `/settings` |
| `src/app/items/[type]/page.tsx` | On `/items/files` and `/items/images`, hide the "New file/image" button for free users and show an upgrade prompt above any existing files |
| `src/components/layout/Sidebar.tsx:381` | Show the `PRO` badge on FILE types only for free users (Pro users see counts) |
| `src/components/homepage/content.ts` | Build `FREE_PLAN_FEATURES` limit text from `FREE_ITEM_LIMIT` / `FREE_COLLECTION_LIMIT` |
| `src/components/homepage/Pricing.tsx` | Optional: point "Go Pro" at `/register?plan=pro`; signed-in users are already redirected from `/register` to `/dashboard`, so a later step could send them to `/settings` instead |
| `src/app/profile/page.tsx` | Optional: show "Free" / "Pro" next to the user's name and "12 / 50 items" for free users |

### 6.10 Config and docs

| File | Change |
|---|---|
| `package.json` | `npm install stripe` (server SDK only; no `@stripe/stripe-js`) |
| `.env.example` | Final list from [§4.7](#47-environment-variables), plus `BILLING_ENABLED` with a comment like `EMAIL_VERIFICATION_ENABLED`'s |
| `.env`, `.env.production` | Same names, kept in parity |
| `context/project-overview.md` | Env block (§12) and routing (§10): move `/api/webhooks/stripe` out of "planned"; note billing lives on `/settings`; replace the `isProUser` NODE_ENV sketch with the flag |

---

## 7. Stripe Dashboard Setup

Do all of this in **test mode** first, then repeat in live mode for production.

1. **Product.** Product catalog → Add product → Name "DevStash Pro".
2. **Prices** on that product:
   - Recurring, **$8.00 USD, monthly** → copy the `price_…` id to `STRIPE_PRICE_ID_MONTHLY`.
   - Recurring, **$72.00 USD, yearly** → copy to `STRIPE_PRICE_ID_YEARLY`.
3. **API key.** Developers → API keys → copy the secret key (`sk_test_…`) to `STRIPE_SECRET_KEY`. Consider a **restricted key** with write access to Checkout Sessions, Customer Portal sessions, Customers and Subscriptions only.
4. **Customer Portal.** Settings → Billing → Customer portal:
   - Allow customers to update payment methods, view invoices and cancel subscriptions (cancel **at period end**).
   - Allow switching plans between the two DevStash Pro prices.
   - Set the default return URL to `<app URL>/settings`.
   - Save; the portal cannot be opened until this configuration exists.
5. **Webhook endpoint (production).** Developers → Webhooks → Add endpoint → `https://<domain>/api/webhooks/stripe`, events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`

   Copy the signing secret (`whsec_…`) to `STRIPE_WEBHOOK_SECRET` in the deploy environment.
6. **Local webhooks.** Install the Stripe CLI, then:

   ```bash
   stripe login
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

   Put the `whsec_…` it prints into `.env` (it differs from the Dashboard endpoint's secret).
7. **Branding (optional).** Settings → Branding: logo, the app's dark colors, so Checkout and the portal match.
8. **Billing retries.** Settings → Billing → Subscriptions and emails → Smart Retries, and what happens after the final retry (cancel the subscription — that sends `customer.subscription.deleted`).

---

## 8. Testing Checklist

### Unit (Vitest)

- [ ] All suites in [§5.9](#59-tests) pass with `npm run test`
- [ ] Mutation checks: user id from input, missing `client_reference_id` check, missing limit check each fail a test
- [ ] `npm run lint` and `npm run build` pass

### Local end to end (`BILLING_ENABLED=true`, `stripe listen` running)

Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 9995` declines, `4000 0025 0000 3155` requires 3-D Secure; any future expiry, any CVC.

- [ ] Free user sees "Free plan" with usage on `/settings`
- [ ] Upgrade (monthly) → Checkout → pay with 4242 → back on `/settings` showing Pro, with a toast, without waiting for the webhook
- [ ] Neon (development branch): `isPro = true`, `stripeCustomerId` and `stripeSubscriptionId` set
- [ ] Webhook log shows 200 for each event; resending an event from the CLI (`stripe events resend <id>`) leaves the row unchanged
- [ ] Upgrade (yearly) on a second account shows "Yearly" and the right renewal date
- [ ] Declined card → stays on Checkout, user still Free
- [ ] Cancel on Checkout → `/settings?checkout=cancelled`, still Free
- [ ] Manage billing → portal → switch monthly ↔ yearly → `/settings` shows the new interval
- [ ] Portal → cancel → "Cancels on …", still Pro until the period end
- [ ] `stripe trigger customer.subscription.deleted` (or cancel immediately in the Dashboard) → `isPro = false`, `stripeSubscriptionId` null; after reload the UI is Free
- [ ] Simulate a failed renewal with a Stripe test clock → `past_due` keeps Pro; final failure cancels → Free
- [ ] Re-subscribe after cancelling reuses the same `stripeCustomerId`
- [ ] Bad signature (`curl -X POST /api/webhooks/stripe -d '{}'`) → 400, nothing written
- [ ] Pasting another user's `session_id` into the success URL does not change either user

### Gating

- [ ] Free user with 50 items: create → toast with the upgrade message, nothing written
- [ ] Free user with 3 collections: create → toast, nothing written
- [ ] Free user: FILE chips locked; direct `POST /api/upload` → 403 before the body is read; crafted `createItem` with a FILE type id → rejected
- [ ] Free user can still open, download, edit and delete existing files and items over the limit
- [ ] Pro user: no limits, uploads work
- [ ] `BILLING_ENABLED` unset in development → everyone is Pro, no Billing buttons

### Account

- [ ] Delete a Pro account → subscription cancelled in Stripe, user deleted, later webhook does not error
- [ ] Sign out and in again keeps Pro; a second browser picks up Pro on its next request

### Browser

- [ ] Billing card at 1440px and 375px, no horizontal overflow
- [ ] Buttons show a pending state and cannot be double-clicked into two Checkout sessions

---

## 9. Implementation Order

Each step is a small slice that can be tested and committed on its own, following the usual feature workflow.

1. **Gate helpers.** `isBillingEnabled` / `isProUser` in `features.ts`, `src/lib/plan.ts`, tests. No behaviour change while billing is off in development.
2. **Limits.** Item and collection limits in `createItem` / `createCollection`, FILE gating in `createItem` and `/api/upload`, tests. Verify with `BILLING_ENABLED=true` and a free user. This also closes the long-standing "limits unenforced" gap even before Stripe exists.
3. **Session.** `jwt` / `session` callbacks in `auth.ts`, type augmentation. Verify by flipping `isPro` on the development branch and reloading.
4. **Stripe setup.** Install `stripe`, env vars, `src/lib/stripe.ts` and its tests; test-mode product, prices and portal in the Dashboard.
5. **Webhook.** `src/lib/billing.ts`, `/api/webhooks/stripe`, tests; verify with `stripe listen` and `stripe trigger`.
6. **Checkout and portal.** `src/actions/billing.ts`, `getBillingUser`, `syncCheckoutSession`, tests.
7. **Settings UI.** Billing section and `BillingCard`; full checkout → portal → cancel run in the browser.
8. **UI hints.** `PlanProvider`, locked FILE chips, files/images upgrade prompt, sidebar badge, homepage constants.
9. **Account deletion.** Cancel the subscription before deleting; test with a Pro account.
10. **Production.** Live-mode product, prices, portal and webhook; production env vars; set `BILLING_ENABLED=true` (or leave unset, which defaults on in production). No migration to deploy.

---

## 10. Open Questions & Risks

- **Existing production users.** With billing on in production, every current user becomes Free with the limits. Users already over 50 items keep their data but cannot add more. Decide whether to grandfather anyone (set `isPro = true` by hand, without a Stripe subscription — note the webhook would never turn that off).
- **Production demo account.** The Audit Security Quick Wins slice found `demo@devstash.io` with the seed password on production. Once billing exists, anyone can sign into it; decide whether it should be Free and whether the password should change.
- **Storing subscription details.** Reading the interval and renewal date from Stripe on each settings visit is simple but adds latency. If that becomes a problem, or another page needs them, add `stripePriceId`, `stripeCurrentPeriodEnd` and `stripeCancelAtPeriodEnd` columns in a migration and write them in `syncSubscription`.
- **Per-request DB read in `jwt`.** Two small primary-key queries per page render. Fine at this scale; revisit with `cache()` if it shows in profiling.
- **Webhook delivery failures.** If the endpoint is down, Stripe retries for up to three days. The checkout success sync covers the common case of a slow webhook, but not a missed `deleted` event; a periodic reconciliation job is possible later but not planned.
- **Tax and currency.** Prices are USD with no tax handling. Stripe Tax (`automatic_tax: { enabled: true }` on Checkout) can be added later without schema changes.
- **Free → Pro → Free storage.** Downgraded users keep their R2 files and can still download them. If storage cost matters, a retention policy is a separate decision.
