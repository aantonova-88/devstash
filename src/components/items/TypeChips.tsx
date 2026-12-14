"use client"

import Link from "next/link"
import { File, Lock } from "lucide-react"
import { Label } from "@/components/ui/label"
import { usePlan } from "@/components/billing/PlanContext"
import { ICON_MAP } from "@/lib/icons"
import { cn } from "@/lib/utils"
import type { SidebarItemType } from "@/lib/db/items"

interface TypeChipsProps {
  types: SidebarItemType[]
  value: string
  onChange: (typeId: string) => void
  disabled?: boolean
}

/** File and Image items need Pro; the server rejects them for Free users. */
export function isProOnlyType(type: Pick<SidebarItemType, "category">): boolean {
  return type.category === "FILE"
}

const CHIP_CLASSES =
  "flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold tracking-wider uppercase transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"

/**
 * Single-choice row of item type chips for the create form. For Free users,
 * Pro-only types render as a locked link to the billing settings instead of a
 * choice.
 */
export function TypeChips({ types, value, onChange, disabled }: TypeChipsProps) {
  const { isPro } = usePlan()

  return (
    <div className="space-y-1.5">
      <Label
        id="new-item-type-label"
        className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase"
      >
        Type
      </Label>
      <div
        role="radiogroup"
        aria-labelledby="new-item-type-label"
        className="flex flex-wrap gap-1.5"
      >
        {types.map((t) => {
          const Icon = ICON_MAP[t.icon] ?? File
          const selected = t.id === value

          if (!isPro && isProOnlyType(t)) {
            return (
              <Link
                key={t.id}
                href="/settings"
                title={`${t.name} items need Pro. Upgrade in settings.`}
                aria-label={`${t.name}: Pro feature, upgrade in settings`}
                className={cn(
                  CHIP_CLASSES,
                  "border-dashed border-border text-muted-foreground/70 hover:bg-muted/60"
                )}
              >
                <Lock className="h-3 w-3" />
                {t.name}
                <span className="rounded bg-muted px-1 text-[9px] text-foreground">Pro</span>
              </Link>
            )
          }

          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(t.id)}
              className={cn(
                CHIP_CLASSES,
                "disabled:pointer-events-none disabled:opacity-50",
                selected
                  ? "border-transparent"
                  : "border-border text-muted-foreground hover:bg-muted/60"
              )}
              style={
                selected
                  ? { color: t.color, backgroundColor: `${t.color}20` }
                  : undefined
              }
            >
              <Icon className="h-3 w-3" />
              {t.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
