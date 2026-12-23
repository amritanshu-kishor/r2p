import { statSync, realpathSync } from 'node:fs';

import { createWorkspace, isSecretPath, isStandardExcluded, WorkspaceError, LIMITS } from './security.mjs';

// Manifest files used to identify languages, frameworks, and package managers.
const LANGUAGE_BY_FILENAME = {
  'package.json': 'JavaScript/TypeScript',
  'tsconfig.json': 'TypeScript',
  'pyproject.toml': 'Python',
  'setup.py': 'Python',
  'requirements.txt': 'Python',
  'Cargo.toml': 'Rust',
  'go.mod': 'Go',
  'pom.xml': 'Java',
  'build.gradle': 'Java',
  'build.gradle.kts': 'Kotlin',
  'composer.json': 'PHP',
  'Gemfile': 'Ruby',
  'mix.exs': 'Elixir',
  'CMakeLists.txt': 'C/C++',
  'Makefile': 'C/C++',
  'csproj': 'C#',
};

const FRAMEWORK_HINTS = [
  { file: 'next.config.js', framework: 'Next.js' },
  { file: 'next.config.mjs', framework: 'Next.js' },
  { file: 'nuxt.config.ts', framework: 'Nuxt' },
  { file: 'vite.config.ts', framework: 'Vite' },
  { file: 'vite.config.js', framework: 'Vite' },
  { file: 'webpack.config.js', framework: 'Webpack' },
  { file: 'angular.json', framework: 'Angular' },
  { file: 'svelte.config.js', framework: 'Svelte' },
  { file: 'remix.config.js', framework: 'Remix' },
  { file: 'manage.py', framework: 'Django' },
  { file: 'nest-cli.json', framework: 'NestJS' },
];

const DEPENDENCY_FRAMEWORKS = {
  express: 'Express', next: 'Next.js', nuxt: 'Nuxt', vite: 'Vite', react: 'React',
  vue: 'Vue', svelte: 'Svelte', django: 'Django', flask: 'Flask', fastapi: 'FastAPI',
  nest: 'NestJS', koa: 'Koa', fastify: 'Fastify',
};

const README_NAMES = ['README.md', 'README.rst', 'README.txt', 'README', 'README.markdown'];

// Root indicators: presence of any of these suggests a project root.
const ROOT_INDICATORS = [
  '.git', 'package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod', 'pom.xml',
  'build.gradle', 'composer.json', 'Gemfile', 'mix.exs', 'CMakeLists.txt', 'Makefile',
  'solution.sln', 'csproj', 'README.md',
];

function readManifest(ws, relPath) {
  try {
    const { content } = ws.readFile(relPath);
    return JSON.parse(content);
  } catch { return null; }
}

export function detectLanguages(files, ws) {
  const languages = new Set();
  const hints = new Set();
  for (const rel of files) {
    const base = rel.split('/').pop();
    const lang = LANGUAGE_BY_FILENAME[base];
    if (lang) languages.add(lang);
    if (base.endsWith('.ts') || base.endsWith('.tsx')) languages.add('TypeScript');
    if (base.endsWith('.js') || base.endsWith('.jsx')) languages.add('JavaScript');
    if (base.endsWith('.py')) languages.add('Python');
    if (base.endsWith('.go')) languages.add('Go');
    if (base.endsWith('.rs')) languages.add('Rust');
    if (base.endsWith('.java')) languages.add('Java');
    if (base.endsWith('.php')) languages.add('PHP');
    if (base.endsWith('.rb')) languages.add('Ruby');
    if (base.endsWith('.cs')) languages.add('C#');
    if (base.endsWith('.cpp') || base.endsWith('.cc') || base.endsWith('.h') ||
        base.endsWith('.hpp') || base.endsWith('.c')) languages.add('C/C++');
    if (base.endsWith('.html')) languages.add('HTML');
    if (base.endsWith('.css')) languages.add('CSS');
    if (base.endsWith('.json') || base.endsWith('.yaml') || base.endsWith('.yml') ||
        base.endsWith('.toml') || base.endsWith('.xml')) hints.add('configuration');
    if (base.endsWith('.md') || base.endsWith('.rst')) hints.add('documentation');
    if (base.endsWith('.test.js') || base.endsWith('.test.ts') ||
        base.endsWith('.spec.js') || base.endsWith('.spec.ts') ||
        rel.includes('/__tests__/') || rel.includes('/test/') ||
        rel.includes('/tests/')) hints.add('tests');
  }
  return { languages: [...languages].sort(), hints: [...hints].sort() };
}

export function detectFrameworks(files, ws) {
  const frameworks = new Set();
  const names = new Set(files.map((f) => f.split('/').pop()));
  for (const { file, framework } of FRAMEWORK_HINTS) {
    if (names.has(file)) frameworks.add(framework);
  }
  // Also map package.json dependency names to frameworks.
  for (const rel of files) {
    if (rel.split('/').pop() !== 'package.json') continue;
    const manifest = readManifest(ws, rel);
    if (!manifest) continue;
    const deps = { ...(manifest.dependencies || {}), ...(manifest.devDependencies || {}) };
    for (const dep of Object.keys(deps)) {
      const framework = DEPENDENCY_FRAMEWORKS[dep.toLowerCase()];
      if (framework) frameworks.add(framework);
    }
  }
  return [...frameworks].sort();
}

export function findReadme(files) {
  for (const name of README_NAMES) {
    const hit = files.find((f) => f.toLowerCase() === name.toLowerCase());
    if (hit) return hit;
  }
  return null;
}

export function categorize(files) {
  const source = [];
  const tests = [];
  const docs = [];
  const config = [];
  const assets = [];
  for (const rel of files) {
    const lower = rel.toLowerCase();
    if (lower.endsWith('.md') || lower.endsWith('.rst') || lower.endsWith('.txt') ||
        lower === 'readme' || lower.endsWith('.adoc')) {
      docs.push(rel);
    } else if (rel.includes('/test') || rel.includes('/tests') || rel.includes('/__tests__') ||
               lower.endsWith('.test.js') || lower.endsWith('.test.ts') ||
               lower.endsWith('.spec.js') || lower.endsWith('.spec.ts') ||
               lower.endsWith('.test.py') || lower.endsWith('_test.py')) {
      tests.push(rel);
    } else if (lower.endsWith('.json') || lower.endsWith('.toml') || lower.endsWith('.yaml') ||
               lower.endsWith('.yml') || lower.endsWith('.xml') || lower.endsWith('.ini') ||
               lower.endsWith('.cfg') || lower.endsWith('.conf') || lower.endsWith('.env')) {
      config.push(rel);
    } else if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') ||
               lower.endsWith('.gif') || lower.endsWith('.svg') || lower.endsWith('.ico') ||
               lower.endsWith('.woff') || lower.endsWith('.woff2') || lower.endsWith('.ttf')) {
      assets.push(rel);
    } else {
      source.push(rel);
    }
  }
  return { source, tests, docs, config, assets };
}

export function detectEntryPoints(files) {
  const candidates = [];
  const names = new Set(files.map((f) => f.split('/').pop()));
  for (const name of ['index.js', 'index.ts', 'main.js', 'main.ts', 'app.js', 'app.ts',
                      'server.js', 'server.ts', 'cli.js', 'cli.ts', 'main.py', 'app.py',
                      'main.go', 'main.rs', 'Main.java', 'Program.cs']) {
    if (names.has(name)) candidates.push(name);
  }
  return candidates;
}

export function detectMonorepo(files) {
  // More than one package manifest anywhere indicates a monorepo / multiple projects.
  const manifestCount = files.filter((f) => LANGUAGE_BY_FILENAME[f.split('/').pop()]).length;
  return manifestCount > 1;
}

export function discover(root, { maxFiles = LIMITS.maxFiles, maxDepth = LIMITS.maxDepth } = {}) {
  const ws = createWorkspace(root);
  const files = [];
  const dirs = [];

  function walk(rel, depth) {
    if (depth > maxDepth) return;
    for (const entry of ws.readdir(rel)) {
      if (files.length + dirs.length >= maxFiles) break;
      if (entry.type === 'dir') { dirs.push(entry.rel); walk(entry.rel, depth + 1); }
      else if (entry.type === 'file') files.push(entry.rel);
    }
  }

  walk('', 0);

  files.sort();
  const { languages, hints } = detectLanguages(files, ws);
  const frameworks = detectFrameworks(files, ws);
  const readme = findReadme(files);
  const entryPoints = detectEntryPoints(files);
  const mono = detectMonorepo(files);
  const categories = categorize(files);

  // Heuristic: count distinct top-level manifest dirs as candidate projects.
  const projectRoots = [root];
  if (mono) {
    const subRoots = new Set();
    for (const f of files) {
      const parts = f.split('/');
      const base = parts.pop();
      if (!LANGUAGE_BY_FILENAME[base]) continue;
      if (parts.length === 0) continue; // root-level manifest, already the root
      subRoots.add(parts.slice(0, Math.min(2, parts.length)).join('/'));
    }
    for (const sub of subRoots) {
      try { projectRoots.push(ws.resolve(sub + '/')); } catch { /* ignore unresolvable */ }
    }
  }

  return {
    root: ws.root,
    fileCount: files.length,
    dirCount: dirs.length,
    monorepo: mono,
    projectRoots: projectRoots.map((p) => p.slice(root.length).replace(/^\/+/, '') || '.'),
    languages,
    hints,
    frameworks,
    readme,
    entryPoints,
    files,
    categories,
    limits: ws.limits(),
  };
}

export { WorkspaceError };
