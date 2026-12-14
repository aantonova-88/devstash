export function isEmailVerificationEnabled(): boolean {
  const raw = process.env.EMAIL_VERIFICATION_ENABLED
  if (raw === undefined) return process.env.NODE_ENV === "production"
  return raw.toLowerCase() === "true"
}

export function isBillingEnabled(): boolean {
  const raw = process.env.BILLING_ENABLED
  if (raw === undefined) return process.env.NODE_ENV === "production"
  return raw.toLowerCase() === "true"
}

/** Everyone is Pro while billing is off, so the gates stay open until it is on. */
export function isProUser(user: { isPro: boolean }): boolean {
  if (!isBillingEnabled()) return true
  return user.isPro
}
