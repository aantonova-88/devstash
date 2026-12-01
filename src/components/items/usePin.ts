"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { toggleItemPin } from "@/actions/items"

interface UsePinOptions {
  id: string
  /** The saved state; the hook's own value is layered on top of it. */
  isPinned: boolean
  /** For callers whose `isPinned` the action's revalidation does not reach. */
  onSaved?: (isPinned: boolean) => void
}

/**
 * Pin state that changes on click and saves in the background, rolling back by
 * itself if the save fails. Works like `useFavorite`, plus a success toast.
 */
export function usePin({ id, isPinned, onSaved }: UsePinOptions) {
  const [, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic(isPinned)

  function togglePin() {
    const next = !optimistic
    // One toast per item, so quick clicks update it rather than stack.
    const toastId = `pin-${id}`

    startTransition(async () => {
      setOptimistic(next)

      try {
        const result = await toggleItemPin({ id, isPinned: next })
        if (result.success) {
          onSaved?.(result.data.isPinned)
          toast.success(result.data.isPinned ? "Item pinned" : "Item unpinned", { id: toastId })
        } else {
          toast.error(result.error, { id: toastId })
        }
      } catch {
        // The request itself failed, e.g. the user is offline.
        toast.error("Could not update pin.", { id: toastId })
      }
    })
  }

  return { isPinned: optimistic, togglePin }
}
