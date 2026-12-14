import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { getBillingUser, getProfileUser } from "@/lib/db/users"
import { getSubscriptionDetails, syncCheckoutSession, type SubscriptionDetails } from "@/lib/billing"
import { isBillingEnabled } from "@/lib/features"
import { getUsage, getUserPlan } from "@/lib/usage-limits"
import { BillingCard } from "@/components/settings/BillingCard"
import { ChangePasswordCard } from "@/components/profile/ChangePasswordCard"
import { DeleteAccountCard } from "@/components/profile/DeleteAccountCard"
import { EditorPreferencesCard } from "@/components/settings/EditorPreferencesCard"

interface SettingsPageProps {
  searchParams: Promise<{ checkout?: string | string[]; session_id?: string | string[] }>
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")
  const userId = session.user.id

  // Back from Checkout: sync now, since the webhook may not have arrived yet.
  // A Stripe error must not break the page; the webhook still covers it.
  const { checkout, session_id: sessionId } = await searchParams
  if (checkout === "success" && typeof sessionId === "string") {
    await syncCheckoutSession(userId, sessionId).catch((err) => {
      console.error("syncCheckoutSession failed", err)
    })
  }

  const [user, billingUser, plan, usage] = await Promise.all([
    getProfileUser(userId),
    getBillingUser(userId),
    getUserPlan(userId),
    getUsage(userId),
  ])
  if (!user || !billingUser) redirect("/sign-in")

  const billingEnabled = isBillingEnabled()
  const subscription =
    billingEnabled && billingUser.stripeSubscriptionId
      ? await loadSubscription(billingUser.stripeSubscriptionId)
      : null

  return (
    <main className="flex-1 overflow-auto p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Customize the code editor, manage billing and your account.
        </p>
      </div>

      {/* Editor preferences */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Editor</h2>
        <EditorPreferencesCard />
      </section>

      {/* Billing — the card carries its own heading */}
      <BillingCard
        billingEnabled={billingEnabled}
        isPro={plan.isPro}
        hasBillingAccount={billingUser.stripeCustomerId !== null}
        subscription={subscription}
        usage={usage}
      />

      {/* Account actions */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Account</h2>
        <div className="space-y-4">
          {user.hasPassword && <ChangePasswordCard />}
          <DeleteAccountCard userEmail={user.email} />
        </div>
      </section>
    </main>
  )
}

/** Renewal details from Stripe; the card falls back to "Pro plan" if Stripe is unreachable. */
async function loadSubscription(subscriptionId: string): Promise<SubscriptionDetails | null> {
  try {
    return await getSubscriptionDetails(subscriptionId)
  } catch (err) {
    console.error("getSubscriptionDetails failed", err)
    return null
  }
}
