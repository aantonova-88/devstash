/** Where signed-in users land, and where the auth pages send them. */
export const SIGNED_IN_HOME = "/dashboard"

const PROTECTED_PREFIXES = ["/dashboard", "/profile", "/settings", "/items", "/collections", "/favorites"]

/** Pages only for signed-out users; a signed-in visitor is sent to SIGNED_IN_HOME. */
const SIGNED_OUT_ONLY = ["/sign-in", "/register"]

/** True for `prefix` itself and anything below it, but not for `/dashboardx`. */
function matches(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

export function isProtectedPath(path: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matches(path, prefix))
}

export function isSignedOutOnlyPath(path: string): boolean {
  return SIGNED_OUT_ONLY.some((prefix) => matches(path, prefix))
}
