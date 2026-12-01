"use client"

import { useState } from "react"
import Link from "next/link"
import { FolderOpen } from "lucide-react"
import { FAVORITE_ROW, FavoritesSection } from "@/components/favorites/FavoritesSection"
import { SortSelect } from "@/components/favorites/SortSelect"
import {
  COLLECTION_SORT_OPTIONS,
  sortFavoriteCollections,
  type CollectionSort,
} from "@/lib/favorites-sort"

interface FavoriteCollectionsProps {
  /** Newest first; see `sortFavoriteCollections`. */
  collections: { id: string; name: string; itemCount: number; dateLabel: string }[]
}

/** The favorite collections list and its sort; hidden when empty. */
export function FavoriteCollections({ collections }: FavoriteCollectionsProps) {
  const [sort, setSort] = useState<CollectionSort>("newest")

  if (collections.length === 0) return null

  return (
    <FavoritesSection
      title="Collections"
      count={collections.length}
      action={
        <SortSelect
          label="Sort collections by"
          value={sort}
          options={COLLECTION_SORT_OPTIONS}
          onChange={setSort}
        />
      }
    >
      {sortFavoriteCollections(collections, sort).map((collection) => (
        <li key={collection.id}>
          <Link href={`/collections/${collection.id}`} className={FAVORITE_ROW}>
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{collection.name}</span>
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
              {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
            </span>
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {collection.dateLabel}
            </span>
          </Link>
        </li>
      ))}
    </FavoritesSection>
  )
}
