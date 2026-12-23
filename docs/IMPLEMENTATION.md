# Implementation report — R2P Phase 1

Status: complete. All 70 tests pass; end-to-end `discover → review → blueprint → validate` verified on a real fixture.

## Stack

- Node.js v22.21.0 ESM, plain JavaScript (no TypeScript build step). Engines: node>=18.
- Stdlib only: `fs`, `path`, `path/posix`, `crypto`, `assert`, `node:test`, `child_process` (git only, read-only), `os`. Zero external dependencies.
- Tests: `node:test` via `npm test` → `node --test test/*.test.mjs` (70 tests, 11 files, 12 fixtures).
- Package: `bin: r2p = bin/r2p.js` (invokable as `node bin/r2p.js` or `r2p` when on PATH).

## Repo layout

```
package.json            # name r2p, bin, test script, engines node>=18
bin/r2p.js              # CLI dispatch: discover | review | blueprint | validate
src/security.mjs        # workspace boundary, symlink guards, gitignore subset matcher,
                        # secret exclusion, permission-aware errors, resource limits
src/discovery.mjs       # file discovery, language/framework detection, readme, entry
                        # points, categorization, monorepo + project-roots detection
src/evidence.mjs        # evidence model {id, claim, source, location, category,
                        # verificationStatus, limitations, relevance}
src/classification.mjs  # feature classification (Verified/Implemented/Partial/
                        # Mocked/Planned/Unknown), audit summary
src/understanding.mjs   # product interpretation: facts vs inferences, central idea,
                        # unresolved fields, ambiguous-project surface
src/audience.mjs        # audience profiles & recommendations
src/storytelling.mjs    # 9 deterministic narrative modules, inference flagged,
                        # no fabricated metrics
src/pageplanning.mjs    # page count 1–9, both selection paths, page objectives
src/schema.mjs          # versioned blueprint schema + strict validator, path-annotated errors
src/review.mjs          # review states proposed→revised→approved→rejected
test/*.test.mjs         # behaviour assertions, not internals
test/fixtures/{12 scenarios}/
README.md
docs/SECURITY.md
docs/SCHEMA.md
docs/IMPLEMENTATION.md  (this file)
```

## Modules & responsibilities

| Module | Responsibility |
|---|---|
| `security.mjs` | `createWorkspace(root)`: resolve/stat/readFile/readdir within boundary; `isSecretPath`, `isStandardExcluded`, `createGitignoreMatcher`; LIMITS; `WorkspaceError`. |
| `discovery.mjs` | `discover(root)`: enumerate files (respects exclusions/gitignore), detect languages/frameworks/readme/entry points, categorize (source/tests/docs/config/assets), detect monorepo + project roots. |
| `evidence.mjs` | `createEvidence` (monotonic id), `stableId` (deterministic dedup), `CATEGORY`/`VERIFICATION` constants, `evidenceSummary`. |
| `classification.mjs` | `classifyFeature`/`classifyFeatures` using evidence-backed rules, `auditSummary`, `CLASSIFICATION` constants. |
| `understanding.mjs` | `interpretProduct` (facts vs inferences), `centralIdea`, `unresolvedFields`; ambiguous projects surface unresolved fields rather than inventing. |
| `audience.mjs` | `AUDIENCES`, `audienceProfile`, `recommendAudiences`, `isValidAudience`. |
| `storytelling.mjs` | `MODULES` (9), `assembleNarrative` (profile-ordered, kind fact/inference/mixed, evidence ids), no-fabricated-metrics checks. |
| `pageplanning.mjs` | `PAGE_GUIDANCE` (1–9), `validPageCount`, `defaultPageCount`, `recommendPageCount`, `pageOrientation`, `planPages`. |
| `schema.mjs` | `SCHEMA_VERSION '1.0.0'`, `BLUEPRINT_SCHEMA` (additionalProperties:false, enums, nullable arrays), `validate`/`validateBlueprint` with path-annotated errors. |
| `review.mjs` | `REVIEW_STATES`, `createReview`/`reviseReview`/`approveReview`/`rejectReview`/`isApproved`/`reviewPayload`. Approved content preserved unless affected. |
| `bin/r2p.js` | CLI: 4 commands, `parseFlags`, page-count decision before analysis, review gate on `--approve`, buildBlueprint, validate wrapper unwrap. |

## Data flow

`discover(root)` → findings JSON → `buildEvidence` (source-inspected evidence items) → `interpretProduct` + `centralIdea` (unresolved, not invented) → `deriveFeatures` → `classifyFeatures` → `auditSummary` → `recommendAudiences`/`audienceProfile` → `assembleNarrative` → `planPages` → `buildDesignDirection` → `buildBlueprint` (validated against schema) → emit JSON. Review state (`proposed → revised → approved`) gates blueprint emission via `--approve`.

Page-count decision (`--pages N` or `--pages recommend`) happens **before** full analysis (section 12).

## Dependencies

None external. `node:test` for testing (bundled). `child_process` used only for read-only git where present.

## Security measures

Read-only analysis. Path-traversal rejection (`..`/absolute → `ESCAPE`). Symlink targets escaping workspace skipped. Workspace boundary via `path.relative` (cross-platform). `.gitignore` subset matcher + standard exclusions (`.git`, `node_modules`, `dist`, `build`, …). Secret exclusion (`.env*`, `.npmrc`, `.netrc`, `id_*`, `*.pem`, `*.key`, `*secret*`, … — contents never read/surfaced). Per-file cap 2 MB, aggregate 50 MB, max 20,000 files, max depth 40. `EACCES`/`EPERM` → report limited evidence, don't crash. No arbitrary code execution. No modification of original files. See `docs/SECURITY.md`.

## Schema

Versioned (`1.0.0`) blueprint with strict validator, `additionalProperties: false`, path-annotated errors, nullable arrays for optional text fields. Extensible for future PDF/DOCX. See `docs/SCHEMA.md`.

## Test commands / results

- `npm test` → `node --test test/*.test.mjs`: **70 pass, 0 fail**.
- End-to-end on `test/fixtures/full-stack`: `discover` → structured findings; `review --pages 3 --audience investors` → 13 sections, state `proposed`; `blueprint --pages 3 --audience investors --approve --out` → validated JSON; `validate` → `{ ok: true, errors: [] }`.

## Known limitations

- Narrative is deterministic template assembly from evidence; host agent supplies deeper reasoning/inference (by design).
- Runtime verification not possible (source inspection only) → `verificationStatus` reflects that.
- gitignore matcher is a common-subset implementation (covers `**`, `?`, anchors, negation, dir-only).
- No PDF/DOCX rendering (out of scope for Phase 1).

## Unfinished features (out of scope, explicitly excluded)

PDF/DOCX generation, independent AI service, external model API, web app/SaaS/frontend, `/gstack` runtime dependency, `/ponytail`.

## Environment compatibility verified

- Windows 11, Node v22.21.0, Bash (POSIX) via Claude Code tooling. Cross-platform path handling (`path.relative`, forward/back separator normalization) exercised in `security.mjs` and `discovery.mjs`.
- ESM (`import`), no `require`.

## Phase 1 completion criteria (section 20)

- [x] `npm test` all green (70/70)
- [x] `r2p discover` + `validate` end-to-end on a real fixture
- [x] Documentation (`README.md`, `docs/SECURITY.md`, `docs/SCHEMA.md`, `docs/IMPLEMENTATION.md`)

Phase 1 complete.
