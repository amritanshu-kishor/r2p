# Security model

`r2p` performs **read-only static analysis** of a workspace. Repository contents are treated as untrusted data. The following rules are enforced in `src/security.mjs` and can never be overridden by repository contents.

## Workspace boundary

`createWorkspace(root)` resolves the root with `realpathSync`. Every read/list/resolve is checked with `path.relative` (cross-platform) so nothing outside the workspace root is accessible. `..` segments and absolute paths are rejected with `WorkspaceError` (code `ESCAPE`).

## Symlinks

Symbolic links are resolved with `realpathSync`; any target that escapes the workspace is skipped entirely.

## Exclusions

- **Standard exclusions** (never part of a pitch): `.git`, `.svn`, `.hg`, `node_modules`, `bower_components`, `dist`, `build`, `out`, `target`, `.next`, `.nuxt`, `.svelte-kit`, `.astro`, `coverage`, `__pycache__`, `venv`, `.venv`, and the files `.gitignore`, `.npmignore`, `.dockerignore`.
- **Project-specific `.gitignore`**: a minimal subset matcher (comments, blanks, negation `!`, trailing-slash dir patterns, `**`, `?`, leading-slash anchoring) is applied on top of standard exclusions.
- **Secret exclusion** (basename, case-insensitive): `.env*`, `.npmrc`, `.netrc`, `.pgpass`, `id_*`, `*.pem`, `*.key`, `*.key.pub`, `*.secret`, `*.credentials`, `*.cred`. Secret file **contents are never read or surfaced**; `readFile` throws `WorkspaceError` (code `SECRET`).

## Size & resource limits

| Limit | Value |
|---|---|
| `maxReadBytes` (per file) | 2 MB |
| `maxTotalBytes` (aggregate) | 50 MB |
| `maxFiles` (scan count) | 20,000 |
| `maxDepth` (traversal depth) | 40 |

Exceeding any limit throws `WorkspaceError` (`ETOOBIG`, `ETOOMUCH`, `ETOOMANY`, `ETOODEEP`) rather than exhausting memory or time.

## Permission-aware

`EACCES`/`EPERM` on read or list is caught and reported as limited evidence (`WorkspaceError`, code `EACCES`) — the CLI does not crash.

## What we never do

- Never execute repository code (no arbitrary code execution).
- Never modify original project files.
- Never transmit source code to external services.
- Never read or surface secret/credential file contents.
- Never emit fabricated metrics; `verificationStatus` reflects source inspection only (no runtime verification).
