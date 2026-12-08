import type { editor } from "monaco-editor"
import type { EditorTheme } from "@/lib/validation/editor-preferences"
import { LANGUAGE_SLUGS } from "@/lib/validation/item"

/**
 * Monaco configuration for the code editor: the loader path, the custom themes
 * and the free-text -> language-id resolver.
 *
 * Type-only import of `monaco-editor` above — this module must stay free of
 * runtime monaco imports so it can be unit tested in Vitest's `node`
 * environment and so monaco itself stays behind the dynamic boundary in
 * `CodeEditor`.
 */

/** Where `scripts/copy-monaco.mjs` puts monaco's AMD distribution. */
export const MONACO_VS_PATH = "/monaco/vs"

/** Editor grows with its content up to this, then scrolls. */
export const CODE_EDITOR_MAX_HEIGHT = 400

/** Vertical breathing room inside the editor, included in its content height. */
export const CODE_EDITOR_PADDING = 12

/** Line height in pixels, in proportion to the font: 20px at the default 12px. */
export function editorLineHeight(fontSize: number): number {
  return Math.round((fontSize * 5) / 3)
}

/**
 * `Item.language` is free text the user types ("TypeScript", "ts", "bash"), but
 * monaco only highlights when handed one of its own language ids. Lowercase and
 * map the spellings developers actually write; anything unrecognised is passed
 * through, since monaco degrades to no highlighting rather than erroring and a
 * pass-through keeps ids we don't enumerate here working.
 */
const LANGUAGE_ALIASES: Record<string, string> = {
  "c#": "csharp",
  "c++": "cpp",
  "objective c": "objective-c",
  "obj-c": "objective-c",
  objc: "objective-c",
  bash: "shell",
  cjs: "javascript",
  console: "shell",
  cs: "csharp",
  docker: "dockerfile",
  dotenv: "ini",
  env: "ini",
  fish: "shell",
  gql: "graphql",
  golang: "go",
  htm: "html",
  js: "javascript",
  jsonc: "json",
  jsx: "javascript",
  kt: "kotlin",
  md: "markdown",
  mdown: "markdown",
  mjs: "javascript",
  plain: "plaintext",
  postgres: "pgsql",
  postgresql: "pgsql",
  ps1: "powershell",
  psql: "pgsql",
  py: "python",
  rb: "ruby",
  rs: "rust",
  sh: "shell",
  shellscript: "shell",
  terminal: "shell",
  terraform: "hcl",
  text: "plaintext",
  tf: "hcl",
  ts: "typescript",
  tsx: "typescript",
  txt: "plaintext",
  vue: "html",
  yml: "yaml",
  zsh: "shell",
}

export function resolveMonacoLanguage(
  language: string | null | undefined,
  fallback = "plaintext",
): string {
  const normalized = language?.trim().toLowerCase()
  if (!normalized) return fallback

  return LANGUAGE_ALIASES[normalized] ?? normalized
}

/**
 * What the editor should highlight as when a code item has no `language` set.
 * Command items are shell far more often than not; snippets could be anything,
 * so they stay unhighlighted rather than guessing wrong.
 */
const SLUG_FALLBACK_LANGUAGE: Record<string, string> = {
  commands: "shell",
}

export function fallbackLanguageForSlug(slug: string): string {
  return SLUG_FALLBACK_LANGUAGE[slug] ?? "plaintext"
}

/**
 * The language to show for an item, matching the code editor's header: the
 * user's own spelling, else the fallback the editor highlights with. `null`
 * for types that have no language field at all.
 */
export function displayLanguage(language: string | null | undefined, slug: string): string | null {
  const own = language?.trim()
  if (own) return own
  return LANGUAGE_SLUGS.has(slug) ? fallbackLanguageForSlug(slug) : null
}

/**
 * Definitions for the selectable themes monaco does not ship; `vs-dark` is built
 * in. Both inherit `vs-dark` for anything not listed. Monaco only accepts hex
 * colors. Bracket pair colors are set explicitly, since they are on by default
 * and would otherwise keep vs-dark's gold.
 */
export const CUSTOM_MONACO_THEMES: Record<
  Exclude<EditorTheme, "vs-dark">,
  editor.IStandaloneThemeData
> = {
  monokai: {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "f8f8f2" },
      { token: "comment", foreground: "88846f" },
      { token: "keyword", foreground: "f92672" },
      { token: "operator", foreground: "f92672" },
      { token: "string", foreground: "e6db74" },
      { token: "string.escape", foreground: "ae81ff" },
      { token: "regexp", foreground: "e6db74" },
      { token: "number", foreground: "ae81ff" },
      { token: "constant", foreground: "ae81ff" },
      { token: "type", foreground: "66d9ef", fontStyle: "italic" },
      { token: "key", foreground: "66d9ef" },
      { token: "string.key.json", foreground: "66d9ef" },
      { token: "string.value.json", foreground: "e6db74" },
      { token: "attribute.name", foreground: "a6e22e" },
      { token: "attribute.value", foreground: "e6db74" },
      { token: "tag", foreground: "f92672" },
      { token: "delimiter", foreground: "f8f8f2" },
      { token: "variable", foreground: "f8f8f2" },
      { token: "variable.predefined", foreground: "66d9ef" },
      { token: "function", foreground: "a6e22e" },
      { token: "metatag", foreground: "f92672" },
      { token: "annotation", foreground: "a6e22e" },
      { token: "invalid", foreground: "f44747" },
    ],
    colors: {
      "editor.background": "#272822",
      "editor.foreground": "#f8f8f2",
      "editorLineNumber.foreground": "#90908a",
      "editorLineNumber.activeForeground": "#c2c2bf",
      "editorCursor.foreground": "#f8f8f0",
      "editor.selectionBackground": "#575b4f",
      "editor.lineHighlightBackground": "#3e3d32",
      "editorIndentGuide.background1": "#464741",
      "editorIndentGuide.activeBackground1": "#767771",
      "editorWhitespace.foreground": "#464741",
      "editorBracketHighlight.foreground1": "#f8f8f2",
      "editorBracketHighlight.foreground2": "#66d9ef",
      "editorBracketHighlight.foreground3": "#a6e22e",
      "editorBracketHighlight.foreground4": "#fd971f",
      "editorBracketHighlight.foreground5": "#ae81ff",
      "editorBracketHighlight.foreground6": "#e6db74",
    },
  },
  "github-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "c9d1d9" },
      { token: "comment", foreground: "8b949e" },
      { token: "keyword", foreground: "ff7b72" },
      { token: "operator", foreground: "ff7b72" },
      { token: "string", foreground: "a5d6ff" },
      { token: "string.escape", foreground: "79c0ff" },
      { token: "regexp", foreground: "7ee787" },
      { token: "number", foreground: "79c0ff" },
      { token: "constant", foreground: "79c0ff" },
      { token: "type", foreground: "ffa657" },
      { token: "key", foreground: "7ee787" },
      { token: "string.key.json", foreground: "7ee787" },
      { token: "string.value.json", foreground: "a5d6ff" },
      { token: "attribute.name", foreground: "79c0ff" },
      { token: "attribute.value", foreground: "a5d6ff" },
      { token: "tag", foreground: "7ee787" },
      { token: "delimiter", foreground: "c9d1d9" },
      { token: "variable", foreground: "c9d1d9" },
      { token: "variable.predefined", foreground: "79c0ff" },
      { token: "function", foreground: "d2a8ff" },
      { token: "metatag", foreground: "ff7b72" },
      { token: "annotation", foreground: "d2a8ff" },
      { token: "invalid", foreground: "ffa198" },
    ],
    colors: {
      "editor.background": "#0d1117",
      "editor.foreground": "#c9d1d9",
      "editorLineNumber.foreground": "#6e7681",
      "editorLineNumber.activeForeground": "#c9d1d9",
      "editorCursor.foreground": "#58a6ff",
      "editor.selectionBackground": "#264f78",
      "editor.lineHighlightBackground": "#161b22",
      "editorIndentGuide.background1": "#21262d",
      "editorIndentGuide.activeBackground1": "#30363d",
      "editorWhitespace.foreground": "#484f58",
      "editorBracketHighlight.foreground1": "#79c0ff",
      "editorBracketHighlight.foreground2": "#56d364",
      "editorBracketHighlight.foreground3": "#e3b341",
      "editorBracketHighlight.foreground4": "#ffa198",
      "editorBracketHighlight.foreground5": "#ff9bce",
      "editorBracketHighlight.foreground6": "#d2a8ff",
    },
  },
}
