"use client"

import { createContext, useContext } from "react"

interface Plan {
  isPro: boolean
}

// Defaults to Pro so a component rendered outside the shell never shows a lock
// the server would not enforce.
const PlanContext = createContext<Plan>({ isPro: true })

/**
 * The user's effective plan for client-side hints (locked chips, badges). The
 * server actions and routes enforce the limits; this only shapes the UI.
 */
export function PlanProvider({ isPro, children }: Plan & { children: React.ReactNode }) {
  return <PlanContext value={{ isPro }}>{children}</PlanContext>
}

export function usePlan(): Plan {
  return useContext(PlanContext)
}
