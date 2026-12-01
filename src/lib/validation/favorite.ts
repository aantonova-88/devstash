import { z } from "zod"

/**
 * Shared by items and collections. Carries the wanted state rather than a
 * "flip it", so a repeated or out-of-date click cannot end up inverted.
 */
export const setFavoriteSchema = z.object({
  id: z.string("Invalid id").trim().min(1, "Invalid id"),
  isFavorite: z.boolean("Invalid favorite value"),
})

export type SetFavoriteInput = z.input<typeof setFavoriteSchema>
export type FavoriteState = z.output<typeof setFavoriteSchema>
