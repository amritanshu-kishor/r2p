# R2P Phase 1 — Final Audit & Refactoring Report

## 1. Initial architecture assessment

R2P Phase 1 is a dependency-free Node.js ESM CLI that performs read-only static analysis of a workspace and emits an evidence-backed, versioned product-pitch blueprint JSON.

**Layered architecture (no circular dependencies):**

```
bin/r2p.js  (CLI orchestration + shared analysis helpers)
├─ src/security.mjs        workspace boundary, symlink/gitignore/secret exclusion,
│                          resource limits, WorkspaceError
├─ src/discovery.mjs       file enumeration, language/framework/readme/entry-point
│                          detection, categorization, monorepo + project roots
├─ src/evidence.mjs        evidence model (id, claim, source, location, category,
│                          verificationStatus, limitations, relevance)
├─ src/classification.mjs  feature classification (Verified/Implemented/Partial/
│                          Mocked/Planned/Unknown), audit summary
├─ src/understanding.mjs   product interpretation (facts vs inferences), central idea,
│                          unresolved fields, ambiguity flag
├─ src/audience.mjs        audience profiles & recommendations
├─ src/storytelling.mjs    9 deterministic narrative modules, inference flagged
├─ src/pageplanning.mjs    page count 1-9, both selection paths, page objectives
├─ src/schema.mjs          versioned blueprint schema + strict validator
└─ src/review.mjs          review states proposed -> revised -> approved -> rejected
```

Dependency direction flows outward from `security`/`evidence` toward `cli`; no cycles. Responsibility split: deterministic utilities in `src/`, host-agent reasoning (inference, positioning, storytelling) isolated and explicitly flagged.

## 2. Original test baseline

`npm test` → `node --test test/*.test.mjs`: **70 pass, 0 fail** across 11 test files, 12 fixtures. All CLI commands (discover/review/blueprint/validate) verified end-to-end on real fixtures.

## 3. Confirmed overlap findings

| # | Finding | Files | Severity |
|---|---|---|---|
| A | Secret filenames leak into directory listings / `discover().files` | `src/security.mjs` (`readdir`, `isExcluded`) | Critical (security) |
| B | `cmdReview` and `cmdBlueprint` contain verbatim duplicates of: `recommend` page-count resolution, `centralIdea({...})` block, audience resolution, uncertainties/limitations | `bin/r2p.js` | High (maintenance/bug risk) |
| C | `buildEvidence` (cli) and `interpretProduct` (understanding) both read discovery fields | `bin/r2p.js`, `src/understanding.mjs` | Low (legitimate separation: evidence trail vs narrative facts) |

## 4. Duplicate code eliminated

Four duplicated blocks (~30 lines total) removed from `cmdReview`/`cmdBlueprint` and consolidated into two shared helpers:

- `resolvePageCount(root, pagesArg)` — page-count decision (user-chosen 1-9 or `recommend` via lightweight discovery).
- `analyzeWorkspace(root, pageCount, audienceArg)` — discovery → evidence → interpretation → classification → narrative → page plan → design.

Both commands now call these helpers; behavior and output are byte-for-byte identical. No functionality removed.

## 5. Modules consolidated

None removed. Two new shared helpers added to `bin/r2p.js`; `cmdReview` and `cmdBlueprint` reduced to thin orchestration over them. No new modules or abstractions introduced.

## 6. Implementations replaced

None replaced by external libraries (zero dependencies retained). Custom `createGitignoreMatcher` kept (minimal subset, no stdlib replacement justified).

## 7. Security corrections

**Fixed:** `readdir` and `isExcluded` now also exclude secret paths via `isSecretPath` (`.env*`, `.npmrc`, `.netrc`, `.pgpass`, `id_*`, `*.pem`, `*.key`, `*.secret`, `*.credentials`, `*.cred` matched case-insensitively on basename). Secret filenames no longer surface in directory listings or `discover().files`, while contents were already never read (`readFile` throws `SECRET`).

**Verified intact:** path-traversal rejection (`..`/absolute/NUL → `ESCAPE`), symlink escape skipping, workspace boundary via `path.relative` (cross-platform), `.gitignore` + standard exclusions, per-file (2 MB) + aggregate (50 MB) read caps, maxFiles 20,000 / maxDepth 40, `EACCES`/`EPERM` permission-aware (no crash), no arbitrary code execution, no file modification, no external transmission.

## 8. Functional corrections

None required — all features were complete and verified (70 tests green before changes). The consolidation (finding B) removes a latent defect risk: previously editing one command's shared block without the other could diverge behavior.

## 9. Files modified

- `src/security.mjs` — secret exclusion added to `readdir` and `isExcluded`.
- `bin/r2p.js` — added `resolvePageCount` + `analyzeWorkspace`; rewrote `cmdReview`/`cmdBlueprint` to use them.
- `test/security.test.mjs` — added regression test "secret files are excluded from directory listings".

## 10. Files deleted

None.

## 11. Dependencies

Added: none. Removed: none. Retained: zero external dependencies (stdlib only: `fs`, `path`, `path/posix`, `crypto`, `assert`, `node:test`, `child_process` [tests only], `os`).

## 12. Tests added or modified

Added: `test/security.test.mjs` — "secret files are excluded from directory listings" (asserts `.env`, `id_rsa`, `cert.pem` absent from `readdir` yields and `isExcluded` returns true; normal files still listed).
Modified: none.

## 13. Actual test execution results

After all changes: **71 pass, 0 fail** (70 original + 1 new regression). End-to-end CLI verification on `test/fixtures/full-stack`:

- `discover` → structured findings (OK)
- `review --pages 3 --audience investors` → state `proposed`, 13 sections, pageCount 3, audience investors (OK)
- `blueprint --pages 3 --audience investors --approve --out` → validated JSON, exit 0 (OK)
- `validate <blueprint>` → `{ ok: true, schemaVersion: "1.0.0", errors: [] }` (OK)

## 14. Final architecture map

Same modular structure as section 1, now with `bin/r2p.js` sharing `resolvePageCount`/`analyzeWorkspace` between `cmdReview` and `cmdBlueprint`. No circular dependencies; no hidden dependencies; all interfaces explicit.

## 15. Final dependency map

```
bin/r2p.js -> all src modules + node:fs
src/security.mjs -> node:crypto, node:fs, node:path
src/discovery.mjs -> src/security.mjs
src/evidence.mjs -> node:crypto
src/classification.mjs -> src/evidence.mjs
src/understanding.mjs -> src/evidence.mjs
src/audience.mjs -> (none)
src/storytelling.mjs -> src/audience.mjs
src/pageplanning.mjs -> src/audience.mjs
src/schema.mjs -> (none)
src/review.mjs -> (none)
```

## 16. Remaining defects

None confirmed. Minor schema permissiveness noted (not defects): `centralMessage` and `themeSelection` are `{type:'object'}` without property constraints (intentionally open for host-agent completion / future PDF/DOCX); `problemAndSolution` has no `required` array. These are documented as extensible/reserved and were left unchanged to avoid speculative rewrites.

Mild overlap (finding C, low): `buildEvidence` and `interpretProduct` both read discovery fields but produce different artifacts (evidence trail vs narrative facts); legitimate separation of concerns, left intact.

## 17. Deferred findings and reasons

- Schema tightening for `centralMessage`/`themeSelection` — deferred: intentionally open for future PDF/DOCX phases; tightening now risks rejecting valid host-agent output.
- None else.

## 18. Verified IDE compatibility

Verified on Windows 11 / Node v22.21.0 (win32):
- CLI is a plain Node ESM script (`node bin/r2p.js`) with `#!/usr/bin/env node` shebang and `package.json` `bin` field.
- Cross-platform path handling (`path.relative`, forward/back separator normalization) exercised in `security.mjs`/`discovery.mjs`.
- Compatible with any host that can run a Node CLI: VS Code terminal, Claude Code, OpenAI Codex.
- No host-specific assumptions; no subprocess execution in source (tests use `child_process.execFileSync` only to invoke the CLI).

Compatibility claimed: VS Code, Claude Code, OpenAI Codex — all via the shared Node CLI (evidenced by CLI integration tests). Universal support not claimed beyond "any Node-capable host."

## 19. Final Phase 1 completion assessment

Section 20 criteria:

- [x] `npm test` all green (71/70+1)
- [x] `r2p discover` + `validate` end-to-end on a real fixture
- [x] Documentation (`README.md`, `docs/SECURITY.md`, `docs/SCHEMA.md`, `docs/IMPLEMENTATION.md`)
- [x] Security controls in executable code (not just docs)
- [x] Review-first workflow (`proposed -> revised -> approved`) gating blueprint emission
- [x] Versioned blueprint schema (`1.0.0`) with strict validator + path-annotated errors
- [x] No PDF/DOCX, no AI service, no external model API, no web app, no `/gstack`, no `/ponytail`

**Phase 1: COMPLETE.** The codebase is simpler (shared helpers), safer (secrets excluded from listings), more cohesive (single analysis path for review/blueprint), and functionally reliable (71/71 tests, end-to-end verified).
