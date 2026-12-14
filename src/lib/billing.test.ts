import { describe, it, expect, vi, beforeEach } from "vitest"
import type Stripe from "stripe"

const updateMany = vi.fn()
const retrieveSubscription = vi.fn()
const retrieveCheckout = vi.fn()

vi.mock("@/lib/prisma", () => ({ prisma: { user: { updateMany } } }))
vi.mock("@/lib/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stripe")>()),
  getStripe: () => ({
    subscriptions: { retrieve: retrieveSubscription },
    checkout: { sessions: { retrieve: retrieveCheckout } },
  }),
}))

const {
  getSubscriptionDetails,
  handleCheckoutCompleted,
  handleStripeEvent,
  syncCheckoutSession,
  syncSubscription,
} = await import("@/lib/billing")

function subscription(overrides: Record<string, unknown> = {}): Stripe.Subscription {
  return {
    id: "sub_1",
    customer: "cus_1",
    status: "active",
    cancel_at: null,
    cancel_at_period_end: false,
    items: {
      data: [{ current_period_end: 1_800_000_000, price: { recurring: { interval: "month" } } }],
    },
    ...overrides,
  } as unknown as Stripe.Subscription
}

function checkoutSession(overrides: Record<string, unknown> = {}): Stripe.Checkout.Session {
  return {
    id: "cs_1",
    client_reference_id: "user_1",
    metadata: { userId: "user_1" },
    customer: "cus_1",
    subscription: "sub_1",
    status: "complete",
    ...overrides,
  } as unknown as Stripe.Checkout.Session
}

function event(type: string, object: unknown): Stripe.Event {
  return { id: "evt_1", type, data: { object } } as unknown as Stripe.Event
}

beforeEach(() => {
  updateMany.mockReset()
  retrieveSubscription.mockReset()
  retrieveCheckout.mockReset()
  updateMany.mockResolvedValue({ count: 1 })
  retrieveSubscription.mockResolvedValue(subscription())
})

describe("syncSubscription", () => {
  it("marks the customer's user Pro with the subscription id when active", async () => {
    await syncSubscription(subscription())

    expect(updateMany).toHaveBeenCalledWith({
      where: { stripeCustomerId: "cus_1" },
      data: { isPro: true, stripeSubscriptionId: "sub_1" },
    })
  })

  it("keeps Pro while a payment is past due", async () => {
    await syncSubscription(subscription({ status: "past_due" }))

    expect(updateMany.mock.calls[0][0].data.isPro).toBe(true)
  })

  it("clears Pro and the subscription id when canceled", async () => {
    await syncSubscription(subscription({ status: "canceled" }))

    expect(updateMany.mock.calls[0][0].data).toEqual({ isPro: false, stripeSubscriptionId: null })
  })

  it("keeps the subscription id but drops Pro for an unpaid subscription", async () => {
    await syncSubscription(subscription({ status: "unpaid" }))

    expect(updateMany.mock.calls[0][0].data).toEqual({ isPro: false, stripeSubscriptionId: "sub_1" })
  })

  it("accepts an expanded customer object", async () => {
    await syncSubscription(subscription({ customer: { id: "cus_9" } }))

    expect(updateMany.mock.calls[0][0].where).toEqual({ stripeCustomerId: "cus_9" })
  })

  it("writes nothing without a customer", async () => {
    await syncSubscription(subscription({ customer: null }))

    expect(updateMany).not.toHaveBeenCalled()
  })

  it("writes the same thing when replayed", async () => {
    await syncSubscription(subscription())
    await syncSubscription(subscription())

    expect(updateMany.mock.calls[0]).toEqual(updateMany.mock.calls[1])
  })
})

describe("handleCheckoutCompleted", () => {
  it("links the customer to the user, then syncs from a fresh subscription", async () => {
    await handleCheckoutCompleted(checkoutSession())

    expect(updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: "user_1" },
      data: { stripeCustomerId: "cus_1" },
    })
    expect(retrieveSubscription).toHaveBeenCalledWith("sub_1")
    expect(updateMany).toHaveBeenNthCalledWith(2, {
      where: { stripeCustomerId: "cus_1" },
      data: { isPro: true, stripeSubscriptionId: "sub_1" },
    })
  })

  it("falls back to metadata.userId", async () => {
    await handleCheckoutCompleted(
      checkoutSession({ client_reference_id: null, metadata: { userId: "user_2" } })
    )

    expect(updateMany.mock.calls[0][0].where).toEqual({ id: "user_2" })
  })

  it.each([
    ["no user id", { client_reference_id: null, metadata: {} }],
    ["no customer", { customer: null }],
    ["no subscription", { subscription: null }],
  ])("writes nothing with %s", async (_label, overrides) => {
    await handleCheckoutCompleted(checkoutSession(overrides))

    expect(updateMany).not.toHaveBeenCalled()
    expect(retrieveSubscription).not.toHaveBeenCalled()
  })
})

describe("handleStripeEvent", () => {
  it("handles checkout.session.completed", async () => {
    await handleStripeEvent(event("checkout.session.completed", checkoutSession()))

    expect(updateMany).toHaveBeenCalledTimes(2)
  })

  it.each(["customer.subscription.created", "customer.subscription.updated"])(
    "%s re-retrieves the subscription instead of trusting the payload",
    async (type) => {
      // The payload is stale (active); Stripe now says canceled.
      retrieveSubscription.mockResolvedValue(subscription({ status: "canceled" }))

      await handleStripeEvent(event(type, subscription({ status: "active" })))

      expect(retrieveSubscription).toHaveBeenCalledWith("sub_1")
      expect(updateMany.mock.calls[0][0].data).toEqual({
        isPro: false,
        stripeSubscriptionId: null,
      })
    }
  )

  it("customer.subscription.deleted clears Pro and the subscription id", async () => {
    await handleStripeEvent(
      event("customer.subscription.deleted", subscription({ status: "canceled" }))
    )

    expect(updateMany).toHaveBeenCalledWith({
      where: { stripeCustomerId: "cus_1" },
      data: { isPro: false, stripeSubscriptionId: null },
    })
  })

  it("only logs invoice.payment_failed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

    await handleStripeEvent(event("invoice.payment_failed", { id: "in_1" }))

    expect(warn).toHaveBeenCalled()
    expect(updateMany).not.toHaveBeenCalled()
  })

  it("ignores other event types", async () => {
    await handleStripeEvent(event("customer.created", { id: "cus_1" }))

    expect(updateMany).not.toHaveBeenCalled()
    expect(retrieveSubscription).not.toHaveBeenCalled()
  })

  it("lets a database error through so the route returns 500 and Stripe retries", async () => {
    updateMany.mockRejectedValue(new Error("db down"))

    await expect(
      handleStripeEvent(event("customer.subscription.deleted", subscription()))
    ).rejects.toThrow("db down")
  })
})

describe("syncCheckoutSession", () => {
  it("syncs a complete session that belongs to the user", async () => {
    retrieveCheckout.mockResolvedValue(checkoutSession())

    await syncCheckoutSession("user_1", "cs_1")

    expect(retrieveCheckout).toHaveBeenCalledWith("cs_1")
    expect(updateMany.mock.calls[0][0]).toEqual({
      where: { id: "user_1" },
      data: { stripeCustomerId: "cus_1" },
    })
  })

  it("refuses another user's session", async () => {
    retrieveCheckout.mockResolvedValue(checkoutSession({ client_reference_id: "user_2" }))

    await syncCheckoutSession("user_1", "cs_1")

    expect(updateMany).not.toHaveBeenCalled()
  })

  it("refuses a session whose only user id is in metadata", async () => {
    retrieveCheckout.mockResolvedValue(
      checkoutSession({ client_reference_id: null, metadata: { userId: "user_1" } })
    )

    await syncCheckoutSession("user_1", "cs_1")

    expect(updateMany).not.toHaveBeenCalled()
  })

  it.each(["open", "expired"])("refuses a %s session", async (status) => {
    retrieveCheckout.mockResolvedValue(checkoutSession({ status }))

    await syncCheckoutSession("user_1", "cs_1")

    expect(updateMany).not.toHaveBeenCalled()
  })
})

describe("getSubscriptionDetails", () => {
  it("reads interval and renewal date from the first subscription item", async () => {
    expect(await getSubscriptionDetails("sub_1")).toEqual({
      interval: "monthly",
      periodEnd: new Date(1_800_000_000 * 1000).toISOString(),
      cancelAtPeriodEnd: false,
    })
    expect(retrieveSubscription).toHaveBeenCalledWith("sub_1")
  })

  it("maps a yearly price", async () => {
    retrieveSubscription.mockResolvedValue(
      subscription({
        items: {
          data: [{ current_period_end: 1_800_000_000, price: { recurring: { interval: "year" } } }],
        },
      })
    )

    expect((await getSubscriptionDetails("sub_1")).interval).toBe("yearly")
  })

  it("reports a cancel at period end", async () => {
    retrieveSubscription.mockResolvedValue(subscription({ cancel_at_period_end: true }))

    expect((await getSubscriptionDetails("sub_1")).cancelAtPeriodEnd).toBe(true)
  })

  it("uses cancel_at as the end date when a cancel is scheduled that way", async () => {
    retrieveSubscription.mockResolvedValue(subscription({ cancel_at: 1_790_000_000 }))

    expect(await getSubscriptionDetails("sub_1")).toEqual({
      interval: "monthly",
      periodEnd: new Date(1_790_000_000 * 1000).toISOString(),
      cancelAtPeriodEnd: true,
    })
  })

  it("returns nulls when the subscription has no items", async () => {
    retrieveSubscription.mockResolvedValue(subscription({ items: { data: [] } }))

    expect(await getSubscriptionDetails("sub_1")).toEqual({
      interval: null,
      periodEnd: null,
      cancelAtPeriodEnd: false,
    })
  })
})
