"use client"

import { useState } from "react"
import { MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog"
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog"
import { PHONE_TOUCH_TARGET } from "@/lib/touch-target"
import { cn } from "@/lib/utils"

interface CollectionCardMenuProps {
  collection: {
    id: string
    name: string
    description: string | null
  }
  isFavorite: boolean
  onToggleFavorite: () => void
}

/**
 * The 3-dots menu on a collection card. It sits above the card's stretched
 * link, so using it never navigates.
 */
export function CollectionCardMenu({
  collection,
  isFavorite,
  onToggleFavorite,
}: CollectionCardMenuProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-xs"
              className={cn("relative z-10 text-muted-foreground", PHONE_TOUCH_TARGET)}
              aria-label={`Actions for ${collection.name}`}
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={onToggleFavorite}>
            <Star />
            {isFavorite ? "Remove from favorites" : "Add to favorites"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditCollectionDialog collection={collection} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteCollectionDialog collection={collection} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  )
}
