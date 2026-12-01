"use client"

import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface FavoriteButtonProps {
  /** Title of the item or collection, for the accessible name. */
  name: string
  isFavorite: boolean
  onToggle: () => void
  variant?: "ghost" | "outline"
  size?: "icon" | "icon-xs"
  className?: string
}

/** Star toggle; state comes from `useFavorite`. */
export function FavoriteButton({
  name,
  isFavorite,
  onToggle,
  variant = "ghost",
  size = "icon-xs",
  className,
}: FavoriteButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn(variant === "ghost" && "text-muted-foreground", className)}
      // The name stays fixed: `aria-pressed` already announces the state.
      aria-label={`Favorite ${name}`}
      aria-pressed={isFavorite}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
      // Item cards are themselves clickable and handle Enter/Space, so those
      // must not reach them. Other keys must still bubble: Escape closes the
      // drawer and Cmd+K opens search from document-level listeners.
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") e.stopPropagation()
      }}
    >
      <Star className={cn(isFavorite && "fill-yellow-400 text-yellow-400")} />
    </Button>
  )
}
