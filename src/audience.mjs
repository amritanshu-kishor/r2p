export const AUDIENCES = [
  'investors',
  'competition-judges',
  'clients',
  'technical-evaluators',
  'academic-evaluators',
  'general',
];

// Narrative priorities per audience. These shape which evidence is emphasized, the
// terminology used, the technical depth, and the closing message.
export function audienceProfile(audience) {
  const profiles = {
    investors: {
      priority: ['problem', 'solution', 'valueProposition', 'validation', 'vision'],
      terminology: 'market opportunity, traction, business model, ROI',
      depth: 'executive',
      evidenceEmphasis: ['validation', 'capabilities', 'market'],
      closing: 'Investment ask and expected return.',
    },
    'competition-judges': {
      priority: ['problem', 'solution', 'differentiation', 'architecture', 'vision'],
      terminology: 'innovation, impact, technical merit, demo',
      depth: 'balanced',
      evidenceEmphasis: ['differentiation', 'architecture', 'capabilities'],
      closing: 'Why this wins the competition.',
    },
    clients: {
      priority: ['solution', 'product experience', 'capabilities', 'validation'],
      terminology: 'use cases, outcomes, reliability, support',
      depth: 'practical',
      evidenceEmphasis: ['capabilities', 'validation', 'tests'],
      closing: 'Next steps to adopt.',
    },
    'technical-evaluators': {
      priority: ['architecture', 'solution', 'capabilities', 'tests', 'limitations'],
      terminology: 'stack, APIs, data flow, scalability, trade-offs',
      depth: 'deep',
      evidenceEmphasis: ['architecture', 'source-code', 'tests'],
      closing: 'Technical assessment and integration points.',
    },
    'academic-evaluators': {
      priority: ['problem', 'solution', 'architecture', 'validation', 'futureDirection'],
      terminology: 'research question, methodology, evaluation, limitations',
      depth: 'deep',
      evidenceEmphasis: ['tests', 'documentation', 'limitations'],
      closing: 'Contribution and future work.',
    },
    general: {
      priority: ['product identity', 'problem', 'solution', 'vision'],
      terminology: 'plain language, what it does, who it helps',
      depth: 'accessible',
      evidenceEmphasis: ['product identity', 'capabilities'],
      closing: 'Why it matters.',
    },
  };
  const profile = profiles[audience];
  if (!profile) throw new Error(`Unknown audience: ${audience}`);
  return { audience, ...profile };
}

// Recommend audiences based on the repository's characteristics.
export function recommendAudiences(discovery, classifiers) {
  const recommended = [];
  const hasTests = discovery.hints && discovery.hints.includes('tests');
  const isLibrary = discovery.languages && discovery.languages.some(
    (l) => l.includes('JavaScript') || l.includes('Python') || l.includes('Rust') || l.includes('Go'));
  const isFrontend = discovery.frameworks.some(
    (f) => ['Next.js', 'Nuxt', 'Angular', 'React', 'Vue', 'Svelte'].includes(f));

  // Full stack / library with tests -> technical evaluators are relevant.
  if (hasTests) recommended.push('technical-evaluators');
  if (isLibrary) recommended.push('clients', 'technical-evaluators');
  if (isFrontend) recommended.push('clients', 'general');
  // Investors and judges are broadly applicable for pitch material.
  recommended.push('investors', 'competition-judges');
  if (!recommended.includes('general')) recommended.push('general');

  // Deduplicate preserving order.
  const seen = new Set();
  const result = [];
  for (const a of recommended) {
    if (!seen.has(a)) { seen.add(a); result.push(a); }
  }
  return result;
}

export function isValidAudience(audience) {
  return AUDIENCES.includes(audience) || (audience && audience.startsWith('custom:'));
}
