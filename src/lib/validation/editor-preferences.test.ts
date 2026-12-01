import { describe, it, expect } from "vitest"
import {
  DEFAULT_EDITOR_PREFERENCES,
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  parseEditorPreferences,
  updateEditorPreferencesSchema,
} from "@/lib/validation/editor-preferences"

const CUSTOM = {
  fontSize: 16,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "monokai",
}

describe("DEFAULT_EDITOR_PREFERENCES", () => {
  // Literal values: every other test compares against the constant itself, so
  // only this one notices a default changing for everyone.
  it("matches the spec, and the original font and tab size", () => {
    expect(DEFAULT_EDITOR_PREFERENCES).toEqual({
      fontSize: 12,
      tabSize: 2,
      wordWrap: true,
      minimap: false,
      theme: "vs-dark",
    })
  })
})

describe("updateEditorPreferencesSchema", () => {
  it("keeps a single change as is, without filling in the other settings", () => {
    expect(updateEditorPreferencesSchema.parse({ minimap: true })).toEqual({ minimap: true })
  })

  it("keeps false, which is a real change", () => {
    expect(updateEditorPreferencesSchema.parse({ wordWrap: false })).toEqual({ wordWrap: false })
  })

  it("accepts every offered option", () => {
    for (const fontSize of EDITOR_FONT_SIZES) {
      expect(updateEditorPreferencesSchema.safeParse({ fontSize }).success).toBe(true)
    }
    for (const tabSize of EDITOR_TAB_SIZES) {
      expect(updateEditorPreferencesSchema.safeParse({ tabSize }).success).toBe(true)
    }
    for (const theme of EDITOR_THEMES) {
      expect(updateEditorPreferencesSchema.safeParse({ theme }).success).toBe(true)
    }
  })

  it.each([
    [{ fontSize: 15 }, "Invalid font size"],
    [{ fontSize: "12" }, "Invalid font size"],
    [{ tabSize: 3 }, "Invalid tab size"],
    [{ wordWrap: "on" }, "Invalid word wrap setting"],
    [{ minimap: 1 }, "Invalid minimap setting"],
    [{ theme: "devstash-dark" }, "Invalid theme"],
    [{ theme: null }, "Invalid theme"],
  ])("rejects %j", (input, message) => {
    const result = updateEditorPreferencesSchema.safeParse(input)
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(message)
  })

  it("rejects the whole update when one of its values is invalid", () => {
    expect(updateEditorPreferencesSchema.safeParse({ minimap: true, tabSize: 3 }).success).toBe(
      false
    )
  })

  it.each([{}, { minimap: undefined }, { userId: "attacker" }])(
    "rejects an update that changes nothing (%j)",
    (input) => {
      const result = updateEditorPreferencesSchema.safeParse(input)
      expect(result.error?.issues[0].message).toBe("No preferences to update")
    }
  )

  it("strips unknown keys", () => {
    expect(updateEditorPreferencesSchema.parse({ minimap: true, isPro: true })).toEqual({
      minimap: true,
    })
  })
})

describe("parseEditorPreferences", () => {
  it.each([null, undefined, "vs-dark", 12, true, [], {}])(
    "returns the defaults for %j",
    (stored) => {
      expect(parseEditorPreferences(stored)).toEqual(DEFAULT_EDITOR_PREFERENCES)
    }
  )

  it("returns valid stored values unchanged", () => {
    expect(parseEditorPreferences(CUSTOM)).toEqual(CUSTOM)
  })

  it("fills in missing settings and keeps the stored ones", () => {
    expect(parseEditorPreferences({ theme: "github-dark" })).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      theme: "github-dark",
    })
  })

  it.each([
    ["fontSize", 999],
    ["tabSize", "4"],
    ["wordWrap", null],
    ["minimap", "yes"],
    ["theme", "removed-theme"],
  ] as const)("resets only %s when it is invalid", (key, value) => {
    expect(parseEditorPreferences({ ...CUSTOM, [key]: value })).toEqual({
      ...CUSTOM,
      [key]: DEFAULT_EDITOR_PREFERENCES[key],
    })
  })

  it("drops unknown keys", () => {
    expect(parseEditorPreferences({ ...CUSTOM, extra: 1 })).toEqual(CUSTOM)
  })
})
