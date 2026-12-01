"use client"

import { createContext, useContext, useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { updateEditorPreferences } from "@/actions/editor-preferences"
import {
  DEFAULT_EDITOR_PREFERENCES,
  type EditorPreferences,
  type UpdateEditorPreferencesInput,
} from "@/lib/validation/editor-preferences"

interface EditorPreferencesContextValue {
  preferences: EditorPreferences
  /** Apply a change immediately and save it in the background. */
  savePreferences: (patch: UpdateEditorPreferencesInput) => void
}

const EditorPreferencesContext = createContext<EditorPreferencesContextValue>({
  preferences: DEFAULT_EDITOR_PREFERENCES,
  savePreferences: () => {},
})

/** One id, so a burst of changes updates a single toast instead of stacking. */
const TOAST_ID = "editor-preferences"

/**
 * Makes the user's editor preferences available to every editor in the shell.
 *
 * The server's value stays the source of truth. Changes are layered on top with
 * `useOptimistic` until the action's revalidation delivers the saved value, so a
 * failed save rolls back by itself without undoing other changes.
 */
export function EditorPreferencesProvider({
  serverPreferences,
  children,
}: {
  serverPreferences: EditorPreferences
  children: React.ReactNode
}) {
  const [, startTransition] = useTransition()
  const [preferences, applyPatch] = useOptimistic(
    serverPreferences,
    (current, patch: UpdateEditorPreferencesInput): EditorPreferences => ({
      ...current,
      ...patch,
    }),
  )

  function savePreferences(patch: UpdateEditorPreferencesInput) {
    startTransition(async () => {
      applyPatch(patch)

      try {
        const result = await updateEditorPreferences(patch)
        if (result.success) {
          toast.success("Editor preferences saved", { id: TOAST_ID })
        } else {
          toast.error(result.error, { id: TOAST_ID })
        }
      } catch {
        // The request itself failed, e.g. the user is offline.
        toast.error("Could not save editor preferences.", { id: TOAST_ID })
      }
    })
  }

  return (
    <EditorPreferencesContext.Provider value={{ preferences, savePreferences }}>
      {children}
    </EditorPreferencesContext.Provider>
  )
}

export function useEditorPreferences(): EditorPreferencesContextValue {
  return useContext(EditorPreferencesContext)
}
