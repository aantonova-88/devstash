import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { getStripe } from "@/lib/stripe"
import { handleStripeEvent } from "@/lib/billing"

/**
 * Stripe webhook endpoint. Stripe signs each request, so there is no session
 * check; the signature is what authenticates it.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature")
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!signature || !secret) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 })
  }

  // Verification needs the raw body; re-serialized JSON would not match.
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
    // 500 makes Stripe retry, which is what a transient DB failure needs.
    console.error("stripe webhook failed", event.type, event.id, err)
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 })
  }
}
