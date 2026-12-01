"use client"

import { CollectionCardMenu } from "@/components/collections/CollectionCardMenu"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { useFavorite } from "@/components/favorites/useFavorite"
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
    <div className="flex shrink-0 items-center gap-1">
      <FavoriteButton
        name={collection.name}
        isFavorite={isFavorite}
        onToggle={toggleFavorite}
        className="relative z-10"
      />
      <CollectionCardMenu
        collection={collection}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  )
}
