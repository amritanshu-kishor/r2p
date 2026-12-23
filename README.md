# r2p — Repository to Pitch (Phase 1)

`r2p` is an IDE-installable AI skill (VS Code, Claude Code, OpenAI Codex) that discovers a workspace, understands the repository, and produces an **evidence-backed, versioned product-pitch blueprint JSON**.

It is a read-only, dependency-free Node.js CLI. No PDF/DOCX rendering, no AI service, no external model API, no web app.

## Install

```bash
cd D:\r2p
npm install
# or invoke directly:
node bin/r2p.js <command> [args]
```

Requires Node.js 18+ (ESM). Test with:

```bash
npm test   # node --test test/*.test.mjs
```

## Commands

```
r2p <command> [args]
```

| Command | Purpose |
|---|---|
| `discover <root>` | Secure workspace discovery → findings JSON (files, languages, frameworks, README, entry points, monorepo, categories). |
| `review <root> [--pages N\|recommend] [--audience X]` | Page-count decision first, then build a 13-section review payload for user approval. |
| `blueprint <root> --pages N --audience X --approve [--out file]` | Generate a validated blueprint JSON. Requires `--approve` (after a review has been approved). Prints JSON to stdout; `--out` additionally writes the file. |
| `validate <blueprint.json>` | Strict schema validation with path-annotated errors. Accepts a raw blueprint or the CLI `{ ok, blueprint }` wrapper. |

### Page count (section 12)

Decided **before** full analysis:
- `--pages N` (user-chosen, integer 1–9)
- `--pages recommend` (recommend based on size/complexity; confirm with the returned number)

### Audiences (section 9)

`investors`, `competition-judges`, `clients`, `technical-evaluators`, `academic-evaluators`, `general`, `custom`. Omit `--audience` to let `r2p` recommend one from the discovery.

### Review workflow (section 15)

`proposed → revised → approved` (or `rejected`). User approval is required before `blueprint` emits anything. `r2p review` produces the review payload; `r2p blueprint --approve` gates on approval.

### Example

```bash
# 1. Discover
node bin/r2p.js discover ./my-repo

# 2. Review (recommend page count, audience investors)
node bin/r2p.js review ./my-repo --pages recommend --audience investors

# 3. Blueprint (only after approval)
node bin/r2p.js blueprint ./my-repo --pages 3 --audience investors --approve --out pitch-blueprint.json

# 4. Validate
node bin/r2p.js validate pitch-blueprint.json
```

## Output

`blueprint` emits a versioned JSON (`schemaVersion: "1.0.0"`) conforming to `docs/SCHEMA.md`: project identity, workspace, tech stack, product interpretation, central message, problem/solution, audience & positioning, evidence, feature classifications, narrative modules, page plan, design direction, review/approval state, uncertainties, and limitations. Extensible for future PDF/DOCX generation.

Every claim carries an evidence item (`id`, `claim`, `source`, `location`, `category`, `verificationStatus`, `limitations`, `relevance`). Analysis is static source inspection only — no runtime behaviour is verified, and no metrics are fabricated.

## Security

Read-only analysis of the repository. Path-traversal protection, symlink safeguards (skip out-of-workspace targets), workspace boundary, per-file + aggregate read size caps, `.gitignore` + standard exclusions, secret exclusion (`.env`, `id_*`, `*.pem`, `*.key`, `*secret*`, `.npmrc`, `.netrc` — contents never read or surfaced), permission-aware (`EACCES`/`EPERM` → report limited evidence, don't crash), resource limits (`maxFiles 20000`, `maxDepth 40`, `maxReadBytes 2MB`, `maxTotalBytes 50MB`), no arbitrary code execution, no modification of original files. See `docs/SECURITY.md`.

## Tests

`npm test` runs 70 assertions across 11 test files plus 12 fixtures. `r2p discover` + `validate` run end-to-end on real fixtures.

## Phase 1 scope (explicitly excluded)

PDF/DOCX generation, independent AI service, external model API, web app/SaaS/frontend, `/gstack` runtime dependency, `/ponytail`.
