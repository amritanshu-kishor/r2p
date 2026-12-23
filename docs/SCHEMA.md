# Blueprint schema (section 16)

Versioned object (`schemaVersion: "1.0.0"`) produced by `r2p blueprint`. Validated strictly by `src/schema.mjs` (`validateBlueprint`) with path-annotated errors; `additionalProperties: false` throughout, so the shape is fixed and extensible for future PDF/DOCX generation.

## Top-level fields

| Field | Type | Notes |
|---|---|---|
| `schemaVersion` | string | Constant `"1.0.0"`. |
| `generatedAt` | string | ISO timestamp. |
| `projectIdentity` | object | `name` (required), `kind` (application\|library\|cli\|frontend\|backend\|full-stack\|monorepo\|unknown), `description` (nullable), `source`. |
| `workspace` | object | `root`, `fileCount`, `dirCount`, `monorepo`, `projectRoots`, `languages`, `frameworks`, `readme` (nullable), `entryPoints`. |
| `technologyStack` | object | `languages`, `frameworks`, `packageManagers`, `databases`, `deployment`. |
| `productInterpretation` | object | `whatItIs`, `problemItSolves`, `intendedUsers`, `proposedSolution`, `valueProposition`, `architecture`, `distinguishingCapabilities`, `currentLimitations`, `apparentFutureDirection` (all text fields nullable). |
| `centralMessage` | object | `audience`, `message` (nullable). |
| `problemAndSolution` | object | `problem` (nullable), `solution` (nullable), `evidenceRefs` (array of evidence ids). |
| `audienceAndPositioning` | object | `audience` (required), `positioning`, `narrativePriorities`, `terminology`, `technicalDepth`, `closingMessage`. |
| `evidence` | array | Evidence items (see below). |
| `featureClassifications` | array | `name`, `classification` (Verified\|Implemented\|Partial\|Mocked\|Planned\|Unknown), `note` (nullable). |
| `narrativeModules` | array | 9 deterministic modules; `key`, `title`, `body`, `evidence` (ids), `kind` (fact\|inference\|mixed). |
| `pagePlan` | object | `pageCount` (1–9), `orientation` (portrait\|landscape), `selectionMethod` (user-chosen\|recommended-confirmed), `pages` (each: page, orientation, purpose, headline, modules, priority). |
| `designDirection` | object | `philosophy`, `paletteSource`, `orientation`, `typography`, `visualRequirements`, `diagramSpecs`, `chartSpecs`. |
| `themeSelection` | object | Reserved for future theming. |
| `sourceReferences` | array | `{ ref, path }` mapping evidence ids to source paths. |
| `uncertainties` | array of string | Surfaced unknowns, not invented. |
| `limitations` | array of string | Static-analysis-only caveats. |
| `review` | object | `state` (proposed\|revised\|approved\|rejected), `approvedAt` (nullable), `approvedBy` (nullable), `revisions`. |

## Evidence item

| Field | Type | Notes |
|---|---|---|
| `id` | string (required) | Monotonic counter by default; `stableId` available for deterministic dedup. |
| `claim` | string (required) | |
| `source` | string (required) | |
| `location` | string\|null | |
| `category` | enum | repository, source-code, configuration, test, runtime, documentation, user-provided |
| `verificationStatus` | enum | source-inspected, test-backed, not-verified, user-provided |
| `limitations` | array of string | |
| `relevance` | string | |

## Validator

`validateBlueprint(blueprint)` returns `{ valid, errors }` where each error has `path` (e.g. `workspace.fileCount`) and `message`. The CLI `validate` command accepts either a raw blueprint or the `{ ok, blueprint }` wrapper and exits non-zero on invalid.

## Versioning

`SCHEMA_VERSION` is `'1.0.0'`. Bumping it (with corresponding schema changes) is the mechanism for forward-compatible evolution toward PDF/DOCX rendering in later phases.
