"use client"

import { useState } from "react"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog"
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { useFavorite } from "@/components/favorites/useFavorite"
import type { CollectionSummary } from "@/lib/db/collections"

/** Favorite / Edit / Delete buttons in the collection page header. */
export function CollectionActions({ collection }: { collection: CollectionSummary }) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const { isFavorite, toggleFavorite } = useFavorite({
    kind: "collection",
    id: collection.id,
    isFavorite: collection.isFavorite,
  })

  return (
    <div className="flex shrink-0 items-center gap-2">
      <FavoriteButton
        name={collection.name}
        isFavorite={isFavorite}
        onToggle={toggleFavorite}
        variant="outline"
        size="icon"
      />
      <Button variant="outline" onClick={() => setEditOpen(true)} aria-label="Edit collection">
        <Pencil />
        {/* Icon-only on phones, so the title keeps room to breathe. */}
        <span className="hidden sm:inline">Edit</span>
      </Button>
      <Button
        variant="destructive"
        size="icon"
        onClick={() => setDeleteOpen(true)}
        aria-label="Delete collection"
      >
        <Trash2 />
      </Button>

      <EditCollectionDialog collection={collection} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteCollectionDialog
        collection={collection}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        redirectTo="/collections"
      />
    </div>
  )
}
