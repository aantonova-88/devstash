"use client"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { SortOption } from "@/lib/favorites-sort"

interface SortSelectProps<T extends string> {
  /** Accessible name, e.g. "Sort items by". */
  label: string
  value: T
  options: SortOption<T>[]
  onChange: (value: T) => void
}

/** Compact sort dropdown for a favorites list heading. */
export function SortSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: SortSelectProps<T>) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next)
      }}
    >
      <SelectTrigger
        size="sm"
        aria-label={label}
        className="gap-1 px-2 font-mono text-[11px] data-[size=sm]:h-6 [&_svg:not([class*='size-'])]:size-3"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start">
        {/* Adds the padding around the options. */}
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
