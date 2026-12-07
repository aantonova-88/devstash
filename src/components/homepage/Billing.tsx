"use client"

import { createContext, useContext, useState } from "react"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { PRO_PRICE, YEARLY_SAVING_PERCENT } from "./content"

interface BillingState {
  yearly: boolean
  setYearly: (yearly: boolean) => void
}

const BillingContext = createContext<BillingState | null>(null)

function useBilling(): BillingState {
  const value = useContext(BillingContext)
  if (!value) throw new Error("useBilling must be used inside BillingProvider")
  return value
}

/** Holds the monthly / yearly choice; the pricing cards themselves stay server-rendered. */
export function BillingProvider({ children }: { children: React.ReactNode }) {
  const [yearly, setYearly] = useState(false)
  return <BillingContext value={{ yearly, setYearly }}>{children}</BillingContext>
}

export function BillingSwitch() {
  const { yearly, setYearly } = useBilling()
  const label = (active: boolean) =>
    cn("cursor-pointer transition-colors", active ? "text-foreground" : "text-muted-foreground")

  return (
    <div role="group" aria-label="Billing period" className="flex items-center justify-center gap-3 text-sm">
      <button type="button" className={label(!yearly)} onClick={() => setYearly(false)}>
        Monthly
      </button>
      <Switch
        checked={yearly}
        onCheckedChange={setYearly}
        aria-label="Bill yearly"
        className="data-checked:bg-type-prompt"
      />
      <button type="button" className={label(yearly)} onClick={() => setYearly(true)}>
        Yearly
        <span className="ml-1 rounded-full bg-type-link/18 px-2 py-0.5 text-xs font-medium text-type-link">
          Save {YEARLY_SAVING_PERCENT}%
        </span>
      </button>
    </div>
  )
}

export function ProPrice() {
  const { yearly } = useBilling()
  return (
    <>
      <p className="mt-4 flex items-baseline gap-1" aria-live="polite">
        <span className="text-[44px] font-bold tracking-tighter">
          ${yearly ? PRO_PRICE.yearly : PRO_PRICE.monthly}
        </span>
        <span className="text-muted-foreground">{yearly ? "/year" : "/month"}</span>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {yearly ? `Billed yearly — $${PRO_PRICE.yearly / 12}/month` : "Billed monthly"}
      </p>
    </>
  )
}
