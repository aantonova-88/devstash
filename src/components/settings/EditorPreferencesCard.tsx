"use client"

import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useEditorPreferences } from "@/components/settings/EditorPreferencesContext"
import {
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  type EditorTheme,
} from "@/lib/validation/editor-preferences"

interface Option<T> {
  value: T
  label: string
}

const THEME_LABELS: Record<EditorTheme, string> = {
  "vs-dark": "VS Dark",
  monokai: "Monokai",
  "github-dark": "GitHub Dark",
}

const FONT_SIZE_OPTIONS = EDITOR_FONT_SIZES.map((value) => ({ value, label: `${value}px` }))
const TAB_SIZE_OPTIONS = EDITOR_TAB_SIZES.map((value) => ({ value, label: `${value} spaces` }))
const THEME_OPTIONS = EDITOR_THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))

/** Editor settings. Every control saves as soon as it changes. */
export function EditorPreferencesCard() {
  const { preferences, savePreferences } = useEditorPreferences()

  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-card px-5">
      <PreferenceRow
        id="editor-font-size"
        label="Font size"
        description="Size of the text in the code editor."
      >
        <PreferenceSelect
          id="editor-font-size"
          value={preferences.fontSize}
          options={FONT_SIZE_OPTIONS}
          onChange={(fontSize) => savePreferences({ fontSize })}
        />
      </PreferenceRow>

      <PreferenceRow
        id="editor-tab-size"
        label="Tab size"
        description="Width of a tab, and how far the Tab key indents."
      >
        <PreferenceSelect
          id="editor-tab-size"
          value={preferences.tabSize}
          options={TAB_SIZE_OPTIONS}
          onChange={(tabSize) => savePreferences({ tabSize })}
        />
      </PreferenceRow>

      <PreferenceRow
        id="editor-theme"
        label="Theme"
        description="Colors used for code and the editor background."
      >
        <PreferenceSelect
          id="editor-theme"
          value={preferences.theme}
          options={THEME_OPTIONS}
          onChange={(theme) => savePreferences({ theme })}
        />
      </PreferenceRow>

      <PreferenceRow
        id="editor-word-wrap"
        label="Word wrap"
        description="Wrap long lines instead of scrolling sideways."
      >
        <Switch
          id="editor-word-wrap"
          checked={preferences.wordWrap}
          onCheckedChange={(wordWrap) => savePreferences({ wordWrap })}
        />
      </PreferenceRow>

      <PreferenceRow
        id="editor-minimap"
        label="Minimap"
        description="Show an overview of the code beside the editor."
      >
        <Switch
          id="editor-minimap"
          checked={preferences.minimap}
          onCheckedChange={(minimap) => savePreferences({ minimap })}
        />
      </PreferenceRow>
    </div>
  )
}

interface PreferenceRowProps {
  id: string
  label: string
  description: string
  children: React.ReactNode
}

function PreferenceRow({ id, label, description, children }: PreferenceRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}

interface PreferenceSelectProps<T> {
  id: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
}

function PreferenceSelect<T extends string | number>({
  id,
  value,
  options,
  onChange,
}: PreferenceSelectProps<T>) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => {
        // Picking the current option again is not a change worth saving.
        if (next !== null && next !== value) onChange(next)
      }}
    >
      <SelectTrigger id={id} className="w-36 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
