import { describe, it, expect, vi, beforeEach } from "vitest"

const auth = vi.fn()
const getBillingUser = vi.fn()
const getUserPlan = vi.fn()
const createCheckout = vi.fn()
const createPortal = vi.fn()
const headers = vi.fn()

vi.mock("@/auth", () => ({ auth }))
vi.mock("next/headers", () => ({ headers }))
vi.mock("@/lib/db/users", () => ({ getBillingUser }))
vi.mock("@/lib/usage-limits", () => ({ getUserPlan }))
vi.mock("@/lib/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stripe")>()),
  getStripe: () => ({
    checkout: { sessions: { create: createCheckout } },
    billingPortal: { sessions: { create: createPortal } },
  }),
}))

const { createCheckoutSession, createPortalSession } = await import("@/actions/billing")

const FREE_USER = {
  email: "demo@devstash.io",
  isPro: false,
  stripeCustomerId: null,
  stripeSubscriptionId: null,
}

beforeEach(() => {
  auth.mockReset()
  getBillingUser.mockReset()
  getUserPlan.mockReset()
  createCheckout.mockReset()
  createPortal.mockReset()
  headers.mockReset()

  vi.stubEnv("NEXTAUTH_URL", "https://devstash.test")
  vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_monthly")
  vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_yearly")

  auth.mockResolvedValue({ user: { id: "user_1" } })
  getBillingUser.mockResolvedValue(FREE_USER)
  getUserPlan.mockResolvedValue({ isPro: false })
  headers.mockResolvedValue(new Headers({ host: "localhost:3000" }))
  createCheckout.mockResolvedValue({ url: "https://checkout.stripe.test/cs_1" })
  createPortal.mockResolvedValue({ url: "https://billing.stripe.test/p_1" })
})

describe("createCheckoutSession", () => {
  it("returns the Checkout URL", async () => {
    expect(await createCheckoutSession({ interval: "monthly" })).toEqual({
      success: true,
      data: { url: "https://checkout.stripe.test/cs_1" },
    })
  })

  it.each([
    ["no session", null],
    ["no user", {}],
    ["no user id", { user: {} }],
  ])("rejects with %s, without calling Stripe", async (_label, session) => {
    auth.mockResolvedValue(session)

    const result = await createCheckoutSession({ interval: "monthly" })

    expect(result).toEqual({ success: false, error: "Not authenticated" })
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it("rejects an invalid interval", async () => {
    const result = await createCheckoutSession({ interval: "weekly" } as never)

    expect(result).toEqual({ success: false, error: "Choose a billing interval." })
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it("rejects a user who already has Pro", async () => {
    getBillingUser.mockResolvedValue({ ...FREE_USER, isPro: true })
    getUserPlan.mockResolvedValue({ isPro: true })

    const result = await createCheckoutSession({ interval: "monthly" })

    expect(result).toEqual({ success: false, error: "You already have Pro." })
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it("rejects when every user is Pro because billing is off", async () => {
    getUserPlan.mockResolvedValue({ isPro: true })

    const result = await createCheckoutSession({ interval: "monthly" })

    expect(result.success).toBe(false)
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it("rejects a user who no longer exists", async () => {
    getBillingUser.mockResolvedValue(null)

    const result = await createCheckoutSession({ interval: "monthly" })

    expect(result).toEqual({ success: false, error: "Not authenticated" })
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it("ties the Checkout to the session user, not anyone named in the input", async () => {
    await createCheckoutSession({ interval: "monthly", userId: "user_2" } as never)

    expect(getBillingUser).toHaveBeenCalledWith("user_1")
    const params = createCheckout.mock.calls[0][0]
    expect(params.client_reference_id).toBe("user_1")
    expect(params.metadata).toEqual({ userId: "user_1" })
    expect(params.subscription_data).toEqual({ metadata: { userId: "user_1" } })
  })

  it("builds a subscription Checkout for the chosen price with the settings URLs", async () => {
    await createCheckoutSession({ interval: "yearly" })

    expect(createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "subscription",
        line_items: [{ price: "price_yearly", quantity: 1 }],
        allow_promotion_codes: true,
        success_url:
          "https://devstash.test/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}",
        cancel_url: "https://devstash.test/settings?checkout=cancelled",
      })
    )
  })

  it("sends the email for a first-time subscriber", async () => {
    await createCheckoutSession({ interval: "monthly" })

    const params = createCheckout.mock.calls[0][0]
    expect(params.customer_email).toBe("demo@devstash.io")
    expect(params).not.toHaveProperty("customer")
  })

  it("reuses an existing Stripe customer", async () => {
    getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" })

    await createCheckoutSession({ interval: "monthly" })

    const params = createCheckout.mock.calls[0][0]
    expect(params.customer).toBe("cus_1")
    expect(params).not.toHaveProperty("customer_email")
  })

  it("falls back to the request host in development without a configured URL", async () => {
    vi.stubEnv("NEXTAUTH_URL", "")
    vi.stubEnv("AUTH_URL", "")

    await createCheckoutSession({ interval: "monthly" })

    expect(createCheckout.mock.calls[0][0].cancel_url).toBe(
      "http://localhost:3000/settings?checkout=cancelled"
    )
  })

  it("fails when Stripe returns no URL", async () => {
    createCheckout.mockResolvedValue({ url: null })

    expect(await createCheckoutSession({ interval: "monthly" })).toEqual({
      success: false,
      error: "Could not start checkout.",
    })
  })

  it("logs a Stripe error and returns a generic message", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    createCheckout.mockRejectedValue(new Error("No such price: price_monthly"))

    const result = await createCheckoutSession({ interval: "monthly" })

    expect(result).toEqual({ success: false, error: "Could not start checkout." })
    expect(error).toHaveBeenCalled()
  })
})

describe("createPortalSession", () => {
  it("opens the portal for the user's customer, returning to settings", async () => {
    getBillingUser.mockResolvedValue({ ...FREE_USER, isPro: true, stripeCustomerId: "cus_1" })

    const result = await createPortalSession()

    expect(result).toEqual({ success: true, data: { url: "https://billing.stripe.test/p_1" } })
    expect(getBillingUser).toHaveBeenCalledWith("user_1")
    expect(createPortal).toHaveBeenCalledWith({
      customer: "cus_1",
      return_url: "https://devstash.test/settings",
    })
  })

  it("rejects an unauthenticated request", async () => {
    auth.mockResolvedValue(null)

    expect(await createPortalSession()).toEqual({ success: false, error: "Not authenticated" })
    expect(createPortal).not.toHaveBeenCalled()
  })

  it("rejects a user without a Stripe customer", async () => {
    expect(await createPortalSession()).toEqual({
      success: false,
      error: "No billing account found.",
    })
    expect(createPortal).not.toHaveBeenCalled()
  })

  it("logs a Stripe error and returns a generic message", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" })
    createPortal.mockRejectedValue(new Error("portal not configured"))

    expect(await createPortalSession()).toEqual({
      success: false,
      error: "Could not open billing.",
    })
    expect(error).toHaveBeenCalled()
  })
})
