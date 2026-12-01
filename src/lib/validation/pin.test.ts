import { describe, it, expect } from "vitest"
import { togglePinSchema } from "@/lib/validation/pin"

describe("togglePinSchema", () => {
  it.each([true, false])("accepts isPinned: %s and trims the id", (isPinned) => {
    expect(togglePinSchema.parse({ id: " id_1 ", isPinned })).toEqual({
      id: "id_1",
      isPinned,
    })
  })

  it.each([undefined, null, 1, "", "   ", { not: "id_1" }])("rejects the id %j", (id) => {
    const result = togglePinSchema.safeParse({ id, isPinned: true })
    expect(result.error?.issues[0].message).toBe("Invalid id")
  })

  it.each([undefined, null, 1, "true", "false"])(
    "rejects isPinned %j rather than coercing it",
    (isPinned) => {
      const result = togglePinSchema.safeParse({ id: "id_1", isPinned })
      expect(result.error?.issues[0].message).toBe("Invalid pin value")
    }
  )

  it("strips unknown keys", () => {
    expect(
      togglePinSchema.parse({ id: "id_1", isPinned: true, userId: "attacker" })
    ).toEqual({ id: "id_1", isPinned: true })
  })
})
