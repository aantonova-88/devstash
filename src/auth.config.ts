import type { NextAuthConfig } from "next-auth"
import GitHub from "next-auth/providers/github"
import Credentials from "next-auth/providers/credentials"
import { SIGNED_IN_HOME, isProtectedPath, isSignedOutOnlyPath } from "@/lib/auth-routes"

export default {
  providers: [
    GitHub({
      allowDangerousEmailAccountLinking: true,
      authorization: { params: { prompt: "consent" } },
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      // Real authorize logic is in auth.ts (needs bcrypt, can't run in edge)
      authorize: () => null,
    }),
  ],
  pages: {
    signIn: "/sign-in",
  },
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, user }) {
      if (user) token.id = user.id
      return token
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id as string
      return session
    },
    authorized({ auth, request: { nextUrl } }) {
      const path = nextUrl.pathname
      if (isProtectedPath(path)) return !!auth?.user

      // Require the id the protected layouts check, so a token without one
      // cannot bounce between /sign-in and /dashboard.
      if (isSignedOutOnlyPath(path) && auth?.user?.id) {
        return Response.redirect(new URL(SIGNED_IN_HOME, nextUrl))
      }
      return true
    },
  },
} satisfies NextAuthConfig
