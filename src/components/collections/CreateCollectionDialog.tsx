"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CollectionForm } from "@/components/collections/CollectionForm"
import { createCollection } from "@/actions/collections"

/**
 * Owns the top bar's "New collection" button and the dialog it opens. The form
 * is only mounted while the dialog is open, so each open starts clean.
 */
export function CreateCollectionDialog() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 h-8 text-xs"
            aria-label="New collection"
            title="New collection"
          />
        }
      >
        <Plus className="h-3.5 w-3.5" />
        {/*
          Icon-only until lg: below sm there is no room for two labels, and at
          md the sidebar leaves the search box too narrow to read.
        */}
        <span className="hidden lg:inline">New collection</span>
      </DialogTrigger>

      <DialogContent className="flex max-h-[85vh] flex-col gap-4 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>
            Group related items together. You can add items to it later.
          </DialogDescription>
        </DialogHeader>

        <CollectionForm
          idPrefix="new-collection"
          submitLabel="Create collection"
          pendingLabel="Creating…"
          onSubmit={createCollection}
          successMessage={(name) => `${name} created`}
          onCancel={() => setOpen(false)}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
