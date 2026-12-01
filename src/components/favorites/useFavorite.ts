"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { setCollectionFavorite } from "@/actions/collections"
import { setItemFavorite } from "@/actions/items"

const SAVE_FAVORITE = {
  item: setItemFavorite,
  collection: setCollectionFavorite,
}

interface UseFavoriteOptions {
  kind: keyof typeof SAVE_FAVORITE
  id: string
  /** The saved state; the hook's own value is layered on top of it. */
  isFavorite: boolean
  /** For callers whose `isFavorite` the action's revalidation does not reach. */
  onSaved?: (isFavorite: boolean) => void
}

/**
 * Favorite state that changes on click and saves in the background.
 *
 * `isFavorite` stays the source of truth: the optimistic value only lasts until
 * the save settles, so a failed one rolls back by itself.
 */
export function useFavorite({ kind, id, isFavorite, onSaved }: UseFavoriteOptions) {
  const [, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic(isFavorite)

  function toggleFavorite() {
    const next = !optimistic

    startTransition(async () => {
      setOptimistic(next)

      try {
        const result = await SAVE_FAVORITE[kind]({ id, isFavorite: next })
        if (result.success) {
          onSaved?.(result.data.isFavorite)
        } else {
          toast.error(result.error)
        }
      } catch {
        // The request itself failed, e.g. the user is offline.
        toast.error("Could not update favorites.")
      }
    })
  }

  return { isFavorite: optimistic, toggleFavorite }
}
