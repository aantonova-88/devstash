"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { updateEditorPreferences as updateEditorPreferencesQuery } from "@/lib/db/users"
import {
  updateEditorPreferencesSchema,
  type EditorPreferences,
  type UpdateEditorPreferencesInput,
} from "@/lib/validation/editor-preferences"
import type { ActionResult } from "@/actions/items"

/**
 * Update the signed-in user's editor preferences. Only the given settings
 * change.
 *
 * Every shell layout passes the preferences to its editors, so the whole layout
 * tree is revalidated.
 */
export async function updateEditorPreferences(
  input: UpdateEditorPreferencesInput
): Promise<ActionResult<EditorPreferences>> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" }
    }

    const parsed = updateEditorPreferencesSchema.safeParse(input)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message }
    }

    const preferences = await updateEditorPreferencesQuery(session.user.id, parsed.data)
    if (!preferences) {
      return { success: false, error: "User not found." }
    }

    revalidatePath("/", "layout")

    return { success: true, data: preferences }
  } catch (err) {
    console.error("updateEditorPreferences failed", err)
    return { success: false, error: "Could not save editor preferences." }
  }
}
