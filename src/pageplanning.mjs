import { audienceProfile } from './audience.mjs';

export const PAGE_GUIDANCE = {
  1: { label: 'concise product pitch', orientation: 'portrait' },
  2: { label: 'executive pitch', orientation: 'landscape' },
  3: { label: 'quick pitch', orientation: 'landscape' },
  4: { label: 'concept pitch', orientation: 'landscape' },
  5: { label: 'competition pitch', orientation: 'landscape' },
  6: { label: 'professional pitch', orientation: 'landscape' },
  7: { label: 'detailed pitch', orientation: 'landscape' },
  8: { label: 'comprehensive pitch', orientation: 'landscape' },
  9: { label: 'full product pitch', orientation: 'landscape' },
};

export function validPageCount(n) {
  return Number.isInteger(n) && n >= 1 && n <= 9;
}

export function defaultPageCount() { return 6; }

// Option B: recommend a page count based on discovery size/complexity.
export function recommendPageCount(discovery, classifiers) {
  let score = 0;
  if (discovery.fileCount > 100) score += 2;
  else if (discovery.fileCount > 20) score += 1;
  if (discovery.monorepo) score += 2;
  if (discovery.languages && discovery.languages.length > 2) score += 1;
  if (discovery.frameworks && discovery.frameworks.length > 1) score += 1;
  const verified = classifiers.filter((c) => c.classification === 'Verified').length;
  if (verified > 3) score += 1;
  if (score >= 6) return 9;
  if (score >= 4) return 7;
  if (score >= 2) return 5;
  return 3;
}

export function pageOrientation(pageCount) {
  return PAGE_GUIDANCE[pageCount] ? PAGE_GUIDANCE[pageCount].orientation : 'landscape';
}

// Build page objectives and headlines per section 12/13. Every page has a distinct
// purpose mapped to narrative modules.
export function planPages({ pageCount, audience, narrative, classifiers, idea }) {
  const profile = requireAudienceProfile(audience);
  const pages = [];
  const moduleKeys = narrative.modules.map((m) => m.key);

  // Distribute modules across pages so each page has a distinct purpose.
  const modulesPerPage = distribute(moduleKeys, pageCount);
  for (let i = 0; i < pageCount; i++) {
    const keys = modulesPerPage[i] || [];
    pages.push({
      page: i + 1,
      orientation: pageOrientation(pageCount),
      purpose: pagePurpose(i + 1, pageCount, profile),
      headline: pageHeadline(i + 1, pageCount, idea),
      modules: keys,
      priority: keys.length ? keys[0] : null,
    });
  }
  return { pageCount, orientation: pageOrientation(pageCount), pages };
}

function distribute(keys, n) {
  const result = Array.from({ length: n }, () => []);
  if (!keys.length) return result;
  for (let i = 0; i < keys.length; i++) {
    result[i % n].push(keys[i]);
  }
  return result;
}

function pagePurpose(index, total, profile) {
  const purposes = [
    'Product identity and central message.',
    'The problem this product addresses.',
    'The proposed solution and how it works.',
    'Product experience and key capabilities.',
    'Architecture and technical approach.',
    'Differentiation from alternatives.',
    'Validation and evidence summary.',
    'Future vision and roadmap.',
    'Closing and call to action.',
  ];
  return purposes[index - 1] || 'Supporting detail.';
}

function pageHeadline(index, total, idea) {
  const headlines = [
    idea.productName && typeof idea.productName === 'string'
      ? idea.productName
      : 'Product pitch',
    'The problem',
    'The solution',
    'Product experience',
    'Architecture',
    'Differentiation',
    'Validation',
    'Vision',
    'Closing',
  ];
  return headlines[index - 1] || `Page ${index}`;
}

function requireAudienceProfile(audience) {
  try { return audienceProfile(audience); } catch { return audienceProfile('general'); }
}
