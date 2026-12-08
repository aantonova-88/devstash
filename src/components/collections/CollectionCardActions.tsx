"use client"

import { CollectionCardMenu } from "@/components/collections/CollectionCardMenu"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { useFavorite } from "@/components/favorites/useFavorite"
import { PHONE_TOUCH_TARGET } from "@/lib/touch-target"
import { cn } from "@/lib/utils"
import type { CollectionSummary } from "@/lib/db/collections"

/**
 * The star and 3-dots menu on a collection card. They share one favorite state,
 * so toggling from the menu updates the star straight away. Both sit above the
 * card's stretched link, so using them never navigates.
 */
export function CollectionCardActions({ collection }: { collection: CollectionSummary }) {
  const { isFavorite, toggleFavorite } = useFavorite({
    kind: "collection",
    id: collection.id,
    isFavorite: collection.isFavorite,
  })

  return (
    <div className="flex shrink-0 items-center gap-1 max-sm:-my-2.5">
      <FavoriteButton
        name={collection.name}
        isFavorite={isFavorite}
        onToggle={toggleFavorite}
        className={cn("relative z-10", PHONE_TOUCH_TARGET)}
      />
      <CollectionCardMenu
        collection={collection}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  )
}
