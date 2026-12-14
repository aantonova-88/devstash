import type Stripe from "stripe"
import { prisma } from "@/lib/prisma"
import { getStripe, isProStatus, stripeId } from "@/lib/stripe"

/**
 * Stripe webhook logic, kept out of the route so it can be unit-tested.
 *
 * Every handler writes state derived from Stripe's current view of the
 * subscription rather than toggling stored state, so a replayed or reordered
 * event writes the same result.
 */

/**
 * Write `isPro` and the subscription id from a subscription, finding the user
 * by customer id. An unknown customer (a deleted account, a customer created in
 * the Dashboard) updates nothing.
 */
export async function syncSubscription(subscription: Stripe.Subscription): Promise<void> {
  const customerId = stripeId(subscription.customer)
  if (!customerId) return

  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: {
      isPro: isProStatus(subscription.status),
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

  // updateMany so a user deleted since Checkout started writes nothing rather
  // than throwing and making Stripe retry forever.
  await prisma.user.updateMany({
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
      // Stripe moves the subscription to past_due, which arrives as an update.
      console.warn("stripe invoice payment failed", event.data.object.id)
      return
    default:
      return
  }
}

/**
 * Sync from a finished Checkout session when the user returns to the success
 * URL, which can arrive before the webhook. Only a complete session started by
 * this user is used, so pasting another user's `session_id` changes nothing.
 */
export async function syncCheckoutSession(userId: string, sessionId: string): Promise<void> {
  const checkout = await getStripe().checkout.sessions.retrieve(sessionId)
  if (checkout.client_reference_id !== userId || checkout.status !== "complete") return
  await handleCheckoutCompleted(checkout)
}

export interface SubscriptionDetails {
  interval: "monthly" | "yearly" | null
  /** ISO date the current period ends: the renewal date, or the cancel date. */
  periodEnd: string | null
  cancelAtPeriodEnd: boolean
}

/**
 * What the settings page shows about a subscription. Since API `2025-03-31.basil`
 * the period end lives on the subscription item, not the subscription.
 */
export async function getSubscriptionDetails(subscriptionId: string): Promise<SubscriptionDetails> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId)
  const item = subscription.items.data[0]
  const recurring = item?.price.recurring?.interval

  // A scheduled cancel shows up either as `cancel_at_period_end` or, in newer
  // API versions, as a `cancel_at` timestamp; treat both as "Cancels on".
  const end = subscription.cancel_at ?? item?.current_period_end ?? null

  return {
    interval: recurring === "month" ? "monthly" : recurring === "year" ? "yearly" : null,
    periodEnd: end === null ? null : new Date(end * 1000).toISOString(),
    cancelAtPeriodEnd: subscription.cancel_at_period_end || subscription.cancel_at !== null,
  }
}
