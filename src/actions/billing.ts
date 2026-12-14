"use server"

import { headers } from "next/headers"
import { z } from "zod"
import { auth } from "@/auth"
import { getBillingUser } from "@/lib/db/users"
import { getStripe, priceIdFor } from "@/lib/stripe"
import { getUserPlan } from "@/lib/usage-limits"
import { getBaseUrl } from "@/lib/base-url"
import type { ActionResult } from "@/actions/items"

const checkoutSchema = z.object({ interval: z.enum(["monthly", "yearly"]) })

export type CheckoutInput = z.input<typeof checkoutSchema>

/**
 * The app's absolute URL for Stripe redirects. `getBaseUrl` prefers the
 * configured URL and refuses to fall back to the Host header in production;
 * in development the request's own host is used.
 */
async function appBaseUrl(): Promise<string> {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? "http"
  return getBaseUrl({ url: `${proto}://${host}` })
}

/**
 * Start a hosted Checkout session for the signed-in user and return its URL.
 * The user id Stripe echoes back to the webhook comes from the session, never
 * from the input.
 */
export async function createCheckoutSession(
  input: CheckoutInput
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" }
    }

    const parsed = checkoutSchema.safeParse(input)
    if (!parsed.success) {
      return { success: false, error: "Choose a billing interval." }
    }

    const userId = session.user.id
    const [user, plan] = await Promise.all([getBillingUser(userId), getUserPlan(userId)])
    if (!user) {
      return { success: false, error: "Not authenticated" }
    }
    if (user.isPro || plan.isPro) {
      return { success: false, error: "You already have Pro." }
    }

    const baseUrl = await appBaseUrl()
    const checkout = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceIdFor(parsed.data.interval), quantity: 1 }],
      client_reference_id: userId,
      metadata: { userId },
      subscription_data: { metadata: { userId } },
      // Reuse the customer so a returning subscriber keeps one Stripe customer.
      ...(user.stripeCustomerId
        ? { customer: user.stripeCustomerId }
        : { customer_email: user.email }),
      allow_promotion_codes: true,
      success_url: `${baseUrl}/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/settings?checkout=cancelled`,
    })
    if (!checkout.url) {
      return { success: false, error: "Could not start checkout." }
    }

    return { success: true, data: { url: checkout.url } }
  } catch (err) {
    console.error("createCheckoutSession failed", err)
    return { success: false, error: "Could not start checkout." }
  }
}

/** Open the Stripe Customer Portal for changing, paying for or cancelling the plan. */
export async function createPortalSession(): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" }
    }

    const user = await getBillingUser(session.user.id)
    if (!user?.stripeCustomerId) {
      return { success: false, error: "No billing account found." }
    }

    const portal = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${await appBaseUrl()}/settings`,
    })

    return { success: true, data: { url: portal.url } }
  } catch (err) {
    console.error("createPortalSession failed", err)
    return { success: false, error: "Could not open billing." }
  }
}
