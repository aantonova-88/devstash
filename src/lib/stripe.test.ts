import { describe, it, expect, vi, beforeEach } from "vitest"

const StripeCtor = vi.fn()
vi.mock("stripe", () => ({
  default: class {
    constructor(key: string) {
      StripeCtor(key)
    }
  },
}))

type StripeModule = typeof import("@/lib/stripe")

// A fresh module per test, since getStripe() caches its client at module scope.
async function load(): Promise<StripeModule> {
  vi.resetModules()
  return import("@/lib/stripe")
}

beforeEach(() => {
  StripeCtor.mockReset()
})

describe("isProStatus", () => {
  it.each([
    ["active", true],
    ["trialing", true],
    ["past_due", true],
    ["canceled", false],
    ["incomplete", false],
    ["incomplete_expired", false],
    ["paused", false],
    ["unpaid", false],
  ])("%s → %s", async (status, expected) => {
    const { isProStatus } = await load()
    expect(isProStatus(status)).toBe(expected)
  })
})

describe("priceIdFor", () => {
  it("reads the monthly and yearly price ids", async () => {
    vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_month")
    vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_year")
    const { priceIdFor } = await load()

    expect(priceIdFor("monthly")).toBe("price_month")
    expect(priceIdFor("yearly")).toBe("price_year")
  })

  it.each([
    ["monthly", "STRIPE_PRICE_ID_MONTHLY"],
    ["yearly", "STRIPE_PRICE_ID_YEARLY"],
  ] as const)("throws when the %s price id is missing", async (interval, name) => {
    vi.stubEnv(name, "")
    const { priceIdFor } = await load()
    expect(() => priceIdFor(interval)).toThrow(interval)
  })
})

describe("stripeId", () => {
  it.each([
    ["cus_123", "cus_123"],
    [{ id: "cus_456" }, "cus_456"],
    [null, null],
    [undefined, null],
  ])("%j → %j", async (value, expected) => {
    const { stripeId } = await load()
    expect(stripeId(value)).toBe(expected)
  })
})

describe("getStripe", () => {
  it("throws without a secret key", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "")
    const { getStripe } = await load()
    expect(() => getStripe()).toThrow("STRIPE_SECRET_KEY")
    expect(StripeCtor).not.toHaveBeenCalled()
  })

  it("builds the client once with the key and reuses it", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_key")
    const { getStripe } = await load()

    const first = getStripe()
    expect(getStripe()).toBe(first)
    expect(StripeCtor).toHaveBeenCalledTimes(1)
    expect(StripeCtor).toHaveBeenCalledWith("sk_test_key")
  })
})
