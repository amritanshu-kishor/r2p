// Shared design tokens interpreted identically by the PDF and DOCX renderers.
// This is the single source of truth for visual identity. Values are platform
// neutral (CSS for PDF; the DOCX renderer converts them to native Word units).
export const DESIGN_TOKENS = {
  page: {
    width: 210,   // mm (A4)
    height: 297,  // mm (A4)
    margin: 20,   // mm
  },
  colors: {
    primary: '#1a1a2e',
    secondary: '#16213e',
    accent: '#e94560',
    background: '#ffffff',
    surface: '#f5f7fa',
    text: '#1a1a2e',
    textMuted: '#6c757d',
    border: '#dee2e6',
    success: '#2e7d32',
    warning: '#b45309',
    danger: '#c62828',
  },
  typography: {
    fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    headingFont: 'Georgia, serif',
    sizes: { h1: 28, h2: 22, h3: 18, h4: 15, body: 14, small: 12 },
    lineHeight: { heading: 1.25, body: 1.6 },
  },
  spacing: { section: 24, paragraph: 12, block: 32, tight: 8 },
  chart: {
    palette: ['#1a1a2e', '#16213e', '#e94560', '#0f3460', '#533483'],
    fontSize: 12,
  },
};

// Default design direction for a pitch, derived from page count & audience.
// Kept here so the model and both renderers share one source.
export function buildDesignDirection(pageCount, audience, idea = {}) {
  const hasProductColours = Array.isArray(idea.capabilities) &&
    idea.capabilities.some((c) => /color|colour|brand|theme/i.test(c));
  return {
    philosophy: 'Minimal, editorial, professional, data-led. Strong typography, clear hierarchy, consistent spacing, purposeful visuals.',
    paletteSource: hasProductColours ? 'product-colours' : 'editorial-palette',
    orientation: pageOrientation(pageCount),
    typography: 'Serif headings, sans-serif body, system font stack, clear scale.',
    visualRequirements: ['Page purpose strip', 'Evidence callouts', 'Architecture diagram placeholder', 'Feature classification table'],
    diagramSpecs: [],
    chartSpecs: [],
  };
}

export function pageOrientation(pageCount) {
  return pageCount <= 2 ? 'portrait' : 'landscape';
}
