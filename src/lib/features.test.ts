import { describe, it, expect, vi } from "vitest"
import { isBillingEnabled, isEmailVerificationEnabled, isProUser } from "@/lib/features"

describe("isEmailVerificationEnabled", () => {
  it("is on in production when the flag is unset", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", undefined)
    expect(isEmailVerificationEnabled()).toBe(true)
  })

  it("is off in development when the flag is unset", () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", undefined)
    expect(isEmailVerificationEnabled()).toBe(false)
  })

  it("honours an explicit true, case-insensitively", () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "TRUE")
    expect(isEmailVerificationEnabled()).toBe(true)
  })

  it("honours an explicit false even in production", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "false")
    expect(isEmailVerificationEnabled()).toBe(false)
  })

  it("treats any other value as off", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "yes")
    expect(isEmailVerificationEnabled()).toBe(false)
  })
})

describe("isBillingEnabled", () => {
  it("is on in production when the flag is unset", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("BILLING_ENABLED", undefined)
    expect(isBillingEnabled()).toBe(true)
  })

  it("is off in development when the flag is unset", () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("BILLING_ENABLED", undefined)
    expect(isBillingEnabled()).toBe(false)
  })

  it.each(["true", "TRUE"])("honours an explicit %s in development", (value) => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("BILLING_ENABLED", value)
    expect(isBillingEnabled()).toBe(true)
  })

  it("honours an explicit false even in production", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("BILLING_ENABLED", "false")
    expect(isBillingEnabled()).toBe(false)
  })
})

describe("isProUser", () => {
  it("follows isPro while billing is on", () => {
    vi.stubEnv("BILLING_ENABLED", "true")
    expect(isProUser({ isPro: true })).toBe(true)
    expect(isProUser({ isPro: false })).toBe(false)
  })

  it("treats everyone as Pro while billing is off", () => {
    vi.stubEnv("BILLING_ENABLED", "false")
    expect(isProUser({ isPro: false })).toBe(true)
    expect(isProUser({ isPro: true })).toBe(true)
  })
})
