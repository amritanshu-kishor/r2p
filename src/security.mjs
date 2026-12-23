import { createHash } from 'node:crypto';
import { statSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { relative, isAbsolute as pathIsAbsoluteFn } from 'node:path';

export class WorkspaceError extends Error {
  constructor(message, code = 'WORKSPACE_ERROR') {
    super(message);
    this.name = 'WorkspaceError';
    this.code = code;
  }
}

// File names/contents that must never be read or surfaced. Matched case-insensitively
// against the basename so secrets are excluded regardless of directory.
const SECRET_BASENAMES = [
  '.env', '.env.local', '.env.development', '.env.test', '.env.production',
  '.npmrc', '.netrc', '.pgpass',
];
const SECRET_PREFIXES = ['.env', 'id_', 'id-'];
const SECRET_SUFFIXES = ['.pem', '.key', '.key.pub', '.secret', '.credentials', '.cred'];

// Standard exclusions that are never part of a pitch (dependency dirs, build output,
// version control, caches). Kept as a common subset; gitignore adds project-specific rules.
const DEFAULT_EXCLUDE_DIRS = new Set([
  '.git', '.svn', '.hg',
  'node_modules', 'bower_components',
  'dist', 'build', 'out', 'target',
  '.next', '.nuxt', '.svelte-kit', '.astro',
  'coverage', '.nyc_output',
  '.cache', '.parcel-cache', '.vite',
  '__pycache__', '.pytest_cache', '.mypy_cache',
  'venv', '.venv', 'env', '.env_dir',
]);

const DEFAULT_EXCLUDE_FILES = new Set([
  '.gitignore', '.npmignore', '.dockerignore',
]);

// Resource limits so large repositories cannot exhaust memory or time.
export const LIMITS = {
  maxFiles: 20000,
  maxDepth: 40,
  maxReadBytes: 2 * 1024 * 1024, // per-file read cap
  maxTotalBytes: 50 * 1024 * 1024, // aggregate read cap
};

// Minimal gitignore matcher: comments, blank lines, negation (!), trailing-slash dir
// patterns, glob stars, and leading-slash anchoring. Not a full implementation, but
// covers the patterns that matter for exclusion decisions.
export function createGitignoreMatcher(patterns, baseDir) {
  const rules = [];
  for (const raw of patterns) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const negated = line.startsWith('!');
    const pattern = negated ? line.slice(1) : line;
    const dirOnly = pattern.endsWith('/');
    const anchored = pattern.startsWith('/');
    const globStar = pattern.includes('**');
    const cleaned = (anchored ? pattern.slice(1) : pattern).replace(/\/+$/, '');
    rules.push({ negated, dirOnly, anchored, globStar, cleaned, re: globToRegExp(cleaned, dirOnly) });
  }
  return (relPath, isDirectory) => {
    let result = false;
    for (const rule of rules) {
      if (rule.anchored) {
        if (!matchesSegment(relPath, rule, isDirectory)) continue;
      } else {
        const parts = relPath.split('/');
        let matched = false;
        for (let i = 0; i < parts.length; i++) {
          if (matchesSegment(parts.slice(i).join('/'), rule, isDirectory)) { matched = true; break; }
        }
        if (!matched) continue;
      }
      result = rule.negated ? false : true;
    }
    return result;
  };

  function matchesSegment(candidate, rule, isDirectory) {
    if (rule.dirOnly && !isDirectory) return false;
    return rule.re.test(candidate);
  }
}

function globToRegExp(pattern, dirOnly) {
  let regex = '';
  let i = 0;
  while (i < pattern.length) {
    const c = pattern[i];
    if (c === '*') {
      if (pattern[i + 1] === '*') {
        const next = pattern[i + 2];
        if (next === '/') { regex += '(?:.+/)?'; i += 3; }
        else { regex += '.*'; i += 2; }
      } else {
        regex += '[^/]*'; i += 1;
      }
    } else if (c === '?') {
      regex += '[^/]'; i += 1;
    } else if ('.+^${}()|[]\\'.includes(c)) {
      regex += '\\' + c; i += 1;
    } else {
      regex += c; i += 1;
    }
  }
  if (dirOnly) regex += '(?:/.*)?';
  return new RegExp(`^${regex}$`);
}

export function isSecretPath(relPath) {
  const base = relPath.split('/').pop().toLowerCase();
  if (SECRET_BASENAMES.includes(base)) return true;
  for (const prefix of SECRET_PREFIXES) if (base.startsWith(prefix)) return true;
  for (const suffix of SECRET_SUFFIXES) if (base.endsWith(suffix)) return true;
  return false;
}

export function isStandardExcluded(relPath, isDirectory) {
  const parts = relPath.split('/');
  for (const part of parts) {
    if (DEFAULT_EXCLUDE_DIRS.has(part.toLowerCase())) return true;
  }
  const base = parts.pop().toLowerCase();
  if (DEFAULT_EXCLUDE_FILES.has(base)) return true;
  return false;
}

export function createWorkspace(root) {
  const rootResolved = realpathSync(root);
  let fileCount = 0;
  let totalBytes = 0;
  let gitignoreMatcher;

  function withinWorkspace(absPath) {
    if (absPath === rootResolved) return true;
    const rel = relative(rootResolved, absPath);
    return !rel.startsWith('..') && !pathIsAbsoluteFn(rel);
  }

  function resolve(relPath) {
    if (relPath === undefined || relPath === null) throw new WorkspaceError('relPath is required');
    if (pathIsAbsoluteFn(relPath)) throw new WorkspaceError(`Absolute paths are not allowed: ${relPath}`);
    if (relPath.includes('\\0')) throw new WorkspaceError('NUL byte in path');
    const segments = relPath.split('/');
    for (const seg of segments) {
      if (seg === '..' || seg === '.') {
        throw new WorkspaceError(`Path traversal is not allowed: ${relPath}`, 'ESCAPE');
      }
    }
    const joined = rootResolved + '/' + relPath;
    let resolved;
    try { resolved = realpathSync(joined); } catch (err) {
      if (err.code === 'ENOENT') throw new WorkspaceError(`Not found: ${relPath}`, 'ENOENT');
      throw new WorkspaceError(`Cannot resolve ${relPath}: ${err.message}`);
    }
    if (!withinWorkspace(resolved)) {
      throw new WorkspaceError(`Path escapes workspace: ${relPath}`, 'ESCAPE');
    }
    return resolved;
  }

  function readGitignore() {
    if (gitignoreMatcher !== undefined) return gitignoreMatcher;
    gitignoreMatcher = null;
    try {
      const content = readFileSync(rootResolved + '/.gitignore', 'utf8');
      gitignoreMatcher = createGitignoreMatcher(content.split(/\r?\n/), rootResolved);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      gitignoreMatcher = () => false;
    }
    return gitignoreMatcher;
  }

  function isAllowed(relPath) {
    try { resolve(relPath); return true; } catch { return false; }
  }

  function stat(relPath) {
    const abs = resolve(relPath);
    return statSync(abs);
  }

  function readFile(relPath, { maxSize = LIMITS.maxReadBytes } = {}) {
    const abs = resolve(relPath);
    if (isSecretPath(relPath)) {
      throw new WorkspaceError(`Secret file contents are never read: ${relPath}`, 'SECRET');
    }
    let statResult;
    try { statResult = statSync(abs); } catch (err) {
      if (err.code === 'ENOENT') throw new WorkspaceError(`Not found: ${relPath}`, 'ENOENT');
      throw new WorkspaceError(`Cannot stat ${relPath}: ${err.message}`);
    }
    if (!statResult.isFile()) throw new WorkspaceError(`Not a regular file: ${relPath}`);
    if (statResult.size > maxSize) {
      throw new WorkspaceError(`File exceeds size limit (${statResult.size} > ${maxSize} bytes): ${relPath}`, 'ETOOBIG');
    }
    totalBytes += statResult.size;
    if (totalBytes > LIMITS.maxTotalBytes) {
      throw new WorkspaceError(`Aggregate read limit exceeded`, 'ETOOMUCH');
    }
    let content;
    try { content = readFileSync(abs, 'utf8'); } catch (err) {
      if (err.code === 'EACCES' || err.code === 'EPERM') {
        throw new WorkspaceError(`Permission denied reading ${relPath}`, 'EACCES');
      }
      throw new WorkspaceError(`Cannot read ${relPath}: ${err.message}`);
    }
    fileCount += 1;
    if (fileCount > LIMITS.maxFiles) {
      throw new WorkspaceError(`File scan limit exceeded`, 'ETOOMANY');
    }
    return { content, size: statResult.size, path: abs };
  }

  function *readdir(relPath) {
    const abs = resolve(relPath);
    let entries;
    try { entries = readdirSync(abs, { withFileTypes: true }); } catch (err) {
      if (err.code === 'EACCES' || err.code === 'EPERM') return;
      throw new WorkspaceError(`Cannot list ${relPath}: ${err.message}`);
    }
    const matcher = readGitignore();
    for (const entry of entries) {
      const rel = relPath ? `${relPath}/${entry.name}` : entry.name;
      if (isStandardExcluded(rel, entry.isDirectory())) continue;
      if (isSecretPath(rel)) continue;
      if (matcher && matcher(rel, entry.isDirectory())) continue;
      if (entry.isSymbolicLink()) {
        let real;
        try { real = realpathSync(abs + '/' + entry.name); } catch { continue; }
        if (!withinWorkspace(real)) continue; // symlink escapes workspace -> skip
        yield { name: entry.name, rel, type: 'link', target: real };
        continue;
      }
      if (entry.isDirectory()) yield { name: entry.name, rel, type: 'dir' };
      else if (entry.isFile()) yield { name: entry.name, rel, type: 'file' };
    }
  }

  return {
    root: rootResolved,
    resolve,
    isAllowed,
    stat,
    readFile,
    readdir,
    isSecretPath,
    isStandardExcluded,
    isExcluded(relPath, isDirectory) {
      readGitignore();
      return isSecretPath(relPath) ||
        isStandardExcluded(relPath, isDirectory) ||
        (gitignoreMatcher ? gitignoreMatcher(relPath, isDirectory) : false);
    },
    secretPath(relPath) { return isSecretPath(relPath); },
    limits() { return { ...LIMITS, scanned: fileCount, bytes: totalBytes }; },
  };
}

