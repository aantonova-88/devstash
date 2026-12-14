import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { getBillingUser } from "@/lib/db/users"
import { getStripe } from "@/lib/stripe"

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const { confirmEmail } = body as { confirmEmail?: string }

    if (!confirmEmail || confirmEmail.trim().toLowerCase() !== session.user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "Email confirmation does not match" },
        { status: 400 },
      )
    }

    // Stop billing before the account goes. Already cancelled or missing is
    // fine; any other Stripe error stops the delete so the user is not left
    // paying for an account that no longer exists.
    const billing = await getBillingUser(session.user.id)
    if (billing?.stripeSubscriptionId) {
      await getStripe()
        .subscriptions.cancel(billing.stripeSubscriptionId)
        .catch((err: unknown) => {
          if ((err as { code?: string } | null)?.code !== "resource_missing") throw err
        })
    }

    await prisma.user.delete({ where: { id: session.user.id } })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("delete account failed", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
