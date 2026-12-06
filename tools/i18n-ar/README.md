# Arabic UI translation tooling (Paperclip AR)

Helper scripts used for the Arabic sweep of `ui/src` (December 2026). They are kept here for
future upstream merges, which surface new English copy that falls back to English until it is
translated. They are standalone scripts, not wired into `package.json`.

Requirements: Node 24 and a TypeScript 5.x `typescript.js` with the compiler API (TypeScript 7 in
this repo is the native build without `ts.createSourceFile`). The scripts currently point at the
copy bundled with VS Code; adjust the `require(...)` path at the top of each `.mjs` file. Paths to
the repo and to a scratch directory are hard-coded near the top of each script.

| Script | Purpose |
|---|---|
| `extract-keys.mjs` | Walks `ui/src` with the TS AST, collects every `tx("…")` / `uiText("…")` key (incl. `context` suffixes), diffs against `ar.json` → `missing.json`, `unused.json`, `dynamic.json`. |
| `scan-residual.mjs` | Lists English text that is still not wrapped (JSX text, text attributes, template literals, object props). |
| `wrap-residual.mjs` | AST rewriter that wraps unwrapped text with `tx()`/`uiText()`: whole-sentence combination with `{{placeholders}}`, singular/plural alternations split into separate keys, attribute templates/conditionals. Dry run by default, `--apply` writes. `wrap-skip-keys.json` holds strings that must stay English. |
| `post-wrap-fixes.py` | Re-applies the source snippets that upstream tests anchor on (`replay-masking.test.tsx`, `chat-ui-contract.test.ts`) and the literal-typed labels, using a pre-wrap git worktree as baseline. |
| `scan-plural.mjs` | Finds `tx()` calls that inject English plural suffixes/nouns through a placeholder (`value: n === 1 ? "" : "s"`), which cannot be translated; fix them by splitting into two keys. |
| `validate.py` / `merge.py` | Validate a translation batch (placeholders, completeness) and merge it into `ar.json` (sorted case-insensitively). |
| `GLOSSARY.md` | Terminology and style rules used for all Arabic strings. |

Workflow after an upstream merge: `extract-keys.mjs` → translate `missing.json` (follow `GLOSSARY.md`) → `merge.py` → `pnpm --filter ui exec vitest run src/i18n`.
