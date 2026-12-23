// PDF renderer. Consumes the shared pitch model (IR) and renders a
// presentation-ready PDF via Playwright (HTML/CSS). Never regenerates content;
//
// Page dimensions, typography, colours and spacing come from the shared design
// tokens so the PDF and DOCX renderers stay visually consistent.
import { chromium } from 'playwright';
import { DESIGN_TOKENS } from './design.mjs';

function escapeHtml(text) {
  return String(text == null ? ''
    : text).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function cssPx(n) { return `${n}px; `; }
function cssMm(n) { return `${n}mm; `; }

// Build one HTML document from the pitch model. Each logical page is a fixed-size
// container so there is no clipping/overflow: content is authored to fit a page.
function buildHtml(model) {
  const { pages, narrative, project, audience, orientation } = model;
  const design = model.design || DESIGN_TOKENS;
  const { colors, typography, spacing, page } = design;
  const isLandscape = orientation === 'landscape';
  const w = isLandscape ? page.height : page.width;
  const h = isLandscape ? page.width : page.height;

  // Index narrative modules by key for quick lookup per page.
  const byKey = {};
  for (const m of narrative) byKey[m.key] = m;

  let out = '';
  for (const p of pages) {
    const module = byKey[(p.modules && p.modules[0]) || ''];
    out += `
<div class="page ${isLandscape ? 'landscape' : 'portrait'}">
  <div class="header">
    <div class="title">${escapeHtml(project.name)}</div>
    <div class="aud">${escapeHtml(audience)}</div>
  </div>
  <div class="body">
    <h1>${escapeHtml(p.headline)}</h1>
    <p class="purpose">${escapeHtml(p.purpose)}</p>
    ${module
      ? `<div class="module"><h2>${escapeHtml(module.title)}</h2><div class="body">${escapeHtml(module.body)}</div></div>`
      : ''
    }
  </div>
  <div class="footer">
    <span>Page ${p.page} of ${pages.length}</span>
  </div>
</div>`;
  }

  const pageCss = isLandscape
    ? `width:${cssMm(w)}height:${cssMm(h)};`
    : `width:${cssMm(w)}height:${cssMm(h)};`;

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  @page { size: ${isLandscape ? 'A4 landscape' : 'A4'}; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; background: ${colors.background}; }
  body { font-family: ${typography.fontFamily}; color: ${colors.text};
    font-size: ${typography.sizes.body}px; line-height: ${typography.lineHeight.body}; }
  .page { ${pageCss} margin: 0 auto ${spacing.block}px auto;
    padding: ${page.margin}mm; page-break-after: always; background: ${colors.background};
    position: relative; overflow: visible; }
  .page:last-child { page-break-after: auto; }
  .page.portrait { width: ${cssMm(page.width)}height: ${cssMm(page.height)}; }
  .page.landscape { width: ${cssMm(page.height)}height: ${cssMm(page.width)}; }
  .header { border-bottom: 1px solid ${colors.border}; padding-bottom: ${spacing.tight}px;
    margin-bottom: ${spacing.section}px; display: flex; justify-content: space-between; align-items: baseline; }
  .title { font-family: ${typography.headingFont}; font-size: ${typography.sizes.h1}px;
    color: ${colors.primary}; font-weight: 700; }
  .aud { font-size: ${typography.sizes.small}px; color: ${colors.textMuted}; }
  .body h1 { font-family: ${typography.headingFont}; font-size: ${typography.sizes.h2}px;
    color: ${colors.secondary}; margin-bottom: ${spacing.paragraph}px; }
  .purpose { font-size: ${typography.sizes.small}px; color: ${colors.textMuted};
    margin-bottom: ${spacing.section}px; font-style: italic; }
  .module h2 { font-size: ${typography.sizes.h3}px; color: ${colors.accent};
    margin-bottom: ${spacing.tight}px; }
  .module .body { font-size: ${typography.sizes.body}px; line-height: ${typography.lineHeight.body}; }
  .footer { position: absolute; bottom: ${page.margin}mm; left: ${page.margin}mm; right: ${page.margin}mm;
    border-top: 1px solid ${colors.border}; padding-top: ${spacing.tight}px;
    font-size: ${typography.sizes.small}px; color: ${colors.textMuted}; text-align: right; }
</style></head><body>${out}</body></html>`;
}

export async function renderPdf(model, outputPath) {
  const html = buildHtml(model);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.pdf({
      path: outputPath,
      landscape: model.orientation === 'landscape',
      printBackground: true,
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
    });
  } finally {
    await browser.close();
  }
  return outputPath;
}
