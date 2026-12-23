import { createEvidence, CATEGORY, VERIFICATION } from './evidence.mjs';

// Central product interpretation. All fields carry an explicit "kind" (fact vs
// inference) so the host agent and the reader can distinguish verified repository
// observations from reasoned conclusions.
export function interpretProduct({ discovery, evidence = [], classifiers = [] }) {
  const facts = [];
  const inferences = [];

  // Repository-level facts.
  facts.push({
    claim: `Repository contains ${discovery.fileCount} files across ${discovery.dirCount} directories.`,
    kind: 'fact',
    source: discovery.root,
    category: CATEGORY.REPOSITORY,
  });
  if (discovery.languages.length) {
    facts.push({
      claim: `Languages detected: ${discovery.languages.join(', ')}.`,
      kind: 'fact',
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
    });
  }
  if (discovery.frameworks.length) {
    facts.push({
      claim: `Frameworks detected: ${discovery.frameworks.join(', ')}.`,
      kind: 'fact',
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
    });
  }
  if (discovery.readme) {
    facts.push({
      claim: `README present: ${discovery.readme}.`,
      kind: 'fact',
      source: discovery.readme,
      category: CATEGORY.DOCUMENTATION,
    });
  } else {
    inferences.push({
      claim: 'No README found; product identity must be inferred from source code only.',
      kind: 'inference',
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
      confidence: 'low',
    });
  }

  const entryPoints = discovery.entryPoints || [];
  if (entryPoints.length) {
    facts.push({
      claim: `Application entry point(s) detected: ${entryPoints.join(', ')}.`,
      kind: 'fact',
      source: entryPoints.join(', '),
      category: CATEGORY.SOURCE_CODE,
    });
  }

  // Monorepo / multi-project is a fact.
  if (discovery.monorepo) {
    facts.push({
      claim: 'Repository appears to be a monorepo with multiple independent projects.',
      kind: 'fact',
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
    });
  }

  // Classifier-driven facts.
  const verified = classifiers.filter((c) => c.classification === 'Verified');
  const implemented = classifiers.filter((c) => c.classification === 'Implemented');
  const planned = classifiers.filter((c) => c.classification === 'Planned');
  if (verified.length) {
    facts.push({
      claim: `${verified.length} feature(s) verified by source + test evidence.`,
      kind: 'fact',
      source: 'feature audit',
      category: CATEGORY.TEST,
    });
  }
  if (implemented.length) {
    facts.push({
      claim: `${implemented.length} feature(s) implemented but behaviour not test-verified.`,
      kind: 'fact',
      source: 'feature audit',
      category: CATEGORY.SOURCE_CODE,
    });
  }
  if (planned.length) {
    inferences.push({
      claim: `${planned.length} feature(s) mentioned as planned/future work only.`,
      kind: 'inference',
      source: 'feature audit',
      category: CATEGORY.DOCUMENTATION,
      confidence: 'medium',
    });
  }

  return {
    facts,
    inferences,
    evidenceCount: evidence.length,
    classifierCount: classifiers.length,
    ambiguous: discovery.readme == null && discovery.languages.length === 0,
  };
}

// Central product idea assembled from evidence. Fields marked "inference" require
// host-agent reasoning; R2P does not invent product identity.
export function centralIdea({ productName, problem, solution, users, valueProposition,
                              architecture, capabilities, limitations, futureDirection }) {
  return {
    productName: productName || { status: 'unresolved', kind: 'inference' },
    problem: problem || { status: 'unresolved', kind: 'inference' },
    solution: solution || { status: 'unresolved', kind: 'inference' },
    users: users || { status: 'unresolved', kind: 'inference' },
    valueProposition: valueProposition || { status: 'unresolved', kind: 'inference' },
    architecture: architecture || { status: 'unresolved', kind: 'inference' },
    capabilities: Array.isArray(capabilities) ? capabilities : [],
    limitations: Array.isArray(limitations) ? limitations : [],
    futureDirection: futureDirection || { status: 'unresolved', kind: 'inference' },
  };
}

export function unresolvedFields(idea) {
  const unresolved = [];
  for (const [key, value] of Object.entries(idea)) {
    if (value && value.status === 'unresolved') unresolved.push(key);
  }
  return unresolved;
}
