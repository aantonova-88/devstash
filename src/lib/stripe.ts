import Stripe from "stripe"

/**
 * Server-side Stripe access. The client is built on first use so importing this
 * module never needs the env; `apiVersion` is left unset so the SDK's pinned
 * version is used.
 */

let client: Stripe | null = null

export function getStripe(): Stripe {
  if (client) return client

  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")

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

// `past_due` keeps Pro while Stripe retries the payment; the subscription moves
// to `canceled` or `unpaid` if the retries fail.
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
