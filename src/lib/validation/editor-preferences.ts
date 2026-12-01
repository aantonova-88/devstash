import { z } from "zod"

export const EDITOR_FONT_SIZES = [12, 13, 14, 16, 18, 20] as const
export const EDITOR_TAB_SIZES = [2, 4, 8] as const
export const EDITOR_THEMES = ["vs-dark", "monokai", "github-dark"] as const

export type EditorTheme = (typeof EDITOR_THEMES)[number]

// No defaults on the fields themselves: in an update a missing key means "leave
// it alone", and a default would silently reset it.
const editorPreferencesSchema = z.object({
  fontSize: z.literal(EDITOR_FONT_SIZES, "Invalid font size"),
  tabSize: z.literal(EDITOR_TAB_SIZES, "Invalid tab size"),
  wordWrap: z.boolean("Invalid word wrap setting"),
  minimap: z.boolean("Invalid minimap setting"),
  theme: z.enum(EDITOR_THEMES, "Invalid theme"),
})

export type EditorPreferences = z.output<typeof editorPreferencesSchema>

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  fontSize: 12,
  tabSize: 2,
  wordWrap: true,
  minimap: false,
  theme: "vs-dark",
}

/** Each control saves on its own, so an update carries only what changed. */
export const updateEditorPreferencesSchema = editorPreferencesSchema
  .partial()
  .refine((patch) => Object.values(patch).some((value) => value !== undefined), {
    message: "No preferences to update",
  })

export type UpdateEditorPreferencesInput = z.input<typeof updateEditorPreferencesSchema>

const { shape } = editorPreferencesSchema

const storedEditorPreferencesSchema = z
  .object({
    fontSize: shape.fontSize.catch(DEFAULT_EDITOR_PREFERENCES.fontSize),
    tabSize: shape.tabSize.catch(DEFAULT_EDITOR_PREFERENCES.tabSize),
    wordWrap: shape.wordWrap.catch(DEFAULT_EDITOR_PREFERENCES.wordWrap),
    minimap: shape.minimap.catch(DEFAULT_EDITOR_PREFERENCES.minimap),
    theme: shape.theme.catch(DEFAULT_EDITOR_PREFERENCES.theme),
  })
  .catch(DEFAULT_EDITOR_PREFERENCES)

/**
 * Read the stored JSON column. Never throws: each missing or invalid value falls
 * back to its own default, so one bad field does not discard the others.
 */
export function parseEditorPreferences(stored: unknown): EditorPreferences {
  return storedEditorPreferencesSchema.parse(stored)
}
