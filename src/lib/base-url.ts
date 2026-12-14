/**
 * The app's absolute base URL for links that leave the app (emails, Stripe
 * redirects). The configured URL wins; the request's own origin is used only
 * outside production, because the Host header is attacker-controlled.
 */
export function getBaseUrl(request: Pick<Request, "url">): string {
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL
  if (process.env.AUTH_URL) return process.env.AUTH_URL
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXTAUTH_URL or AUTH_URL must be set in production")
  }
  return new URL(request.url).origin
}
