import { describe, expect, it } from "vitest"
import { SIGNED_IN_HOME, isProtectedPath, isSignedOutOnlyPath } from "./auth-routes"

describe("isSignedOutOnlyPath", () => {
  it.each(["/sign-in", "/register", "/sign-in/", "/register/extra"])("matches %s", (path) => {
    expect(isSignedOutOnlyPath(path)).toBe(true)
  })

  it.each([
    "/",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/sign-inx",
    "/registered",
    "/dashboard",
    "/api/auth/register",
  ])("does not match %s", (path) => {
    expect(isSignedOutOnlyPath(path)).toBe(false)
  })
})

describe("isProtectedPath", () => {
  it.each([
    "/dashboard",
    "/profile",
    "/settings",
    "/items/snippets",
    "/collections",
    "/collections/abc",
    "/favorites",
  ])("protects %s", (path) => {
    expect(isProtectedPath(path)).toBe(true)
  })

  it.each(["/", "/sign-in", "/register", "/forgot-password", "/dashboardx", "/itemsfoo"])(
    "does not protect %s",
    (path) => {
      expect(isProtectedPath(path)).toBe(false)
    }
  )

  it("never overlaps with the signed-out-only pages", () => {
    expect(isSignedOutOnlyPath(SIGNED_IN_HOME)).toBe(false)
    expect(isProtectedPath(SIGNED_IN_HOME)).toBe(true)
  })
})
