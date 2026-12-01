import { z } from "zod"

/** Carries the wanted state rather than a "flip it"; see `setFavoriteSchema`. */
export const togglePinSchema = z.object({
  id: z.string("Invalid id").trim().min(1, "Invalid id"),
  isPinned: z.boolean("Invalid pin value"),
})

export type TogglePinInput = z.input<typeof togglePinSchema>
export type PinState = z.output<typeof togglePinSchema>
