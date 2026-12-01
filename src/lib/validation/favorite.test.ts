import { describe, it, expect } from "vitest"
import { setFavoriteSchema } from "@/lib/validation/favorite"

describe("setFavoriteSchema", () => {
  it.each([true, false])("accepts isFavorite: %s and trims the id", (isFavorite) => {
    expect(setFavoriteSchema.parse({ id: " id_1 ", isFavorite })).toEqual({
      id: "id_1",
      isFavorite,
    })
  })

  it.each([undefined, null, 1, "", "   ", { not: "id_1" }])("rejects the id %j", (id) => {
    const result = setFavoriteSchema.safeParse({ id, isFavorite: true })
    expect(result.error?.issues[0].message).toBe("Invalid id")
  })

  it.each([undefined, null, 1, "true", "false"])(
    "rejects isFavorite %j rather than coercing it",
    (isFavorite) => {
      const result = setFavoriteSchema.safeParse({ id: "id_1", isFavorite })
      expect(result.error?.issues[0].message).toBe("Invalid favorite value")
    }
  )

  it("strips unknown keys", () => {
    expect(
      setFavoriteSchema.parse({ id: "id_1", isFavorite: true, userId: "attacker" })
    ).toEqual({ id: "id_1", isFavorite: true })
  })
})
