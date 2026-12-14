"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CreditCard } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { createCheckoutSession, createPortalSession } from "@/actions/billing"
import { PRO_PRICE, YEARLY_SAVING_PERCENT } from "@/components/homepage/content"
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/plan-limits"
import { formatDate } from "@/lib/utils"
import type { BillingInterval } from "@/lib/stripe"
import type { SubscriptionDetails } from "@/lib/billing"
import type { Usage } from "@/lib/usage-limits"

interface BillingCardProps {
  billingEnabled: boolean
  isPro: boolean
  hasBillingAccount: boolean
  subscription: SubscriptionDetails | null
  usage: Usage
}

const INTERVAL_LABELS = { monthly: "Monthly", yearly: "Yearly" } as const

/** The Billing section: current plan, with Upgrade (Free) or Manage billing (Pro). */
export function BillingCard({
  billingEnabled,
  isPro,
  hasBillingAccount,
  subscription,
  usage,
}: BillingCardProps) {
  useCheckoutToast()

  return (
    <section
      aria-labelledby="billing-heading"
      className="space-y-5 rounded-lg border border-border bg-card p-5"
    >
      <div className="space-y-1">
        <h2 id="billing-heading" className="flex items-center gap-2 text-base font-semibold">
          <CreditCard className="h-4 w-4" aria-hidden />
          Billing
        </h2>
        <p className="text-sm text-muted-foreground">Manage your subscription and billing</p>
      </div>

      {!billingEnabled ? (
        <div>
          <p className="text-sm font-medium">Billing disabled</p>
          <p className="mt-1 text-sm text-muted-foreground">
            All features are unlocked in development.
          </p>
        </div>
      ) : isPro ? (
        <ProPlan hasBillingAccount={hasBillingAccount} subscription={subscription} />
      ) : (
        <FreePlan usage={usage} />
      )}
    </section>
  )
}

function CurrentPlan({ plan }: { plan: string }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium">
      Current plan:
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{plan}</span>
    </p>
  )
}

function FreePlan({ usage }: { usage: Usage }) {
  const [pending, setPending] = useState<BillingInterval | null>(null)

  async function upgrade(interval: BillingInterval) {
    setPending(interval)
    const result = await createCheckoutSession({ interval })
    if (result.success) {
      // Keep both buttons disabled while the browser leaves for Checkout.
      window.location.assign(result.data.url)
      return
    }
    setPending(null)
    toast.error(result.error)
  }

  return (
    <div className="space-y-5">
      <CurrentPlan plan="Free" />

      <div className="space-y-1 text-sm">
        <p>
          {usage.items}/{FREE_ITEM_LIMIT} items
        </p>
        <p>
          {usage.collections}/{FREE_COLLECTION_LIMIT} collections
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => upgrade("monthly")} disabled={pending !== null}>
          {pending === "monthly" ? "Opening checkout…" : `Upgrade $${PRO_PRICE.monthly}/mo`}
        </Button>
        <Button variant="outline" onClick={() => upgrade("yearly")} disabled={pending !== null}>
          {pending === "yearly"
            ? "Opening checkout…"
            : `Upgrade $${PRO_PRICE.yearly}/yr (save ${YEARLY_SAVING_PERCENT}%)`}
        </Button>
      </div>
    </div>
  )
}

function ProPlan({
  hasBillingAccount,
  subscription,
}: {
  hasBillingAccount: boolean
  subscription: SubscriptionDetails | null
}) {
  const [pending, setPending] = useState(false)

  async function manage() {
    setPending(true)
    const result = await createPortalSession()
    if (result.success) {
      window.location.assign(result.data.url)
      return
    }
    setPending(false)
    toast.error(result.error)
  }

  const periodEnd = subscription?.periodEnd ? formatDate(subscription.periodEnd) : null

  return (
    <div className="space-y-5">
      <CurrentPlan plan="Pro" />

      {(subscription?.interval || periodEnd) && (
        <div className="space-y-1 text-sm">
          {subscription?.interval && <p>{INTERVAL_LABELS[subscription.interval]}</p>}
          {periodEnd && (
            <p className="text-muted-foreground">
              {subscription?.cancelAtPeriodEnd ? `Cancels on ${periodEnd}` : `Renews on ${periodEnd}`}
            </p>
          )}
        </div>
      )}

      {hasBillingAccount && (
        <Button variant="outline" onClick={manage} disabled={pending}>
          {pending ? "Opening billing…" : "Manage billing"}
        </Button>
      )}
    </div>
  )
}

/** Toast once for the Checkout return URL, then drop the query string. */
function useCheckoutToast() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const checkout = searchParams.get("checkout")
    if (checkout === "success") {
      toast.success("Thanks for subscribing to DevStash Pro!", { id: "checkout-success" })
    } else if (checkout === "cancelled") {
      toast("Checkout cancelled. You have not been charged.", { id: "checkout-cancelled" })
    } else {
      return
    }
    router.replace("/settings", { scroll: false })
  }, [router, searchParams])
}
