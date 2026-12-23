// DOCX renderer. Consumes the shared pitch model (IR) and produces a genuinely
// editable Word document: native headings, editable paragraphs, real page breaks,
// matching margins/typography/colours from the shared design tokens. Content is
// never regenerated per format.
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak,
  AlignmentType, convertInchesToTwip, createPageSize, createPageMargin,
  PageOrientation,
} from 'docx';
import * as fs from 'node:fs';
import { DESIGN_TOKENS } from './design.mjs';

const { colors: c, typography: ty, page: pg } = DESIGN_TOKENS;
const MM_TO_IN = 1 / 25.4;

function esc(t) { return String(t == null ? '' : t); }

function pt(size) { return Math.round(size * 2); }

function run(text, { size = ty.sizes.body, bold = false, italic = false,
  color = c.text, font = ty.fontFamily } = {}) {
  return new TextRun({
    text: esc(text), bold, italic, size: pt(size), color, font,
  });
}

function a4Twips(orientation) {
  // A4: 210 mm x 297 mm. convertInchesToTwip expects inches.
  const wIn = pg.width * MM_TO_IN;
  const hIn = pg.height * MM_TO_IN;
  const width = Math.round(convertInchesToTwip(wIn));
  const height = Math.round(convertInchesToTwip(hIn));
  return createPageSize({
    width, height,
    orientation: orientation === PageOrientation.LANDSCAPE ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
  });
}

export async function renderDocx(model, outputPath) {
  const { pages, narrative, project, audience, orientation } = model;

  // Index narrative modules by key for lookup per page.
  const byKey = {};
  for (const m of narrative) byKey[m.key] = m;

  const children = [];

  // Title block (first page).
  children.push(new Paragraph({
    children: [run(esc(project.name), { size: ty.sizes.h1, bold: true, color: c.primary, font: ty.headingFont })],
    alignment: AlignmentType.CENTER,
    spacing: { before: convertInchesToTwip(0.4), after: convertInchesToTwip(0.1) },
  }));
  if (project.description) {
    children.push(new Paragraph({
      children: [run(esc(project.description), { size: ty.sizes.body, color: c.text, italic: true })],
      alignment: AlignmentType.CENTER,
      spacing: { after: convertInchesToTwip(0.4) },
    }));
  }
  children.push(new Paragraph({
    children: [run(`Audience: ${esc(audience)}`, { size: ty.sizes.small, color: c.textMuted, italic: true })],
    alignment: AlignmentType.CENTER,
    spacing: { after: convertInchesToTwip(0.6) },
  }));

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    if (i > 0) children.push(new PageBreak());

    const module = byKey[(p.modules && p.modules[0]) || ''];

    // Page headline — native Heading 1 (Word navigation / TOC).
    children.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      text: esc(p.headline),
      spacing: { before: convertInchesToTwip(0.05), after: convertInchesToTwip(0.15) },
    }));

    // Page purpose strip.
    children.push(new Paragraph({
      children: [run(esc(p.purpose), { size: ty.sizes.small, color: c.textMuted, italic: true })],
      spacing: { after: convertInchesToTwip(0.25) },
      border: { bottom: { style: 'single', size: 4, color: c.border.replace('#', '') } },
    }));

    if (module) {
      // Module title — native Heading 2.
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        text: esc(module.title),
        spacing: { before: convertInchesToTwip(0.1), after: convertInchesToTwip(0.1) },
      }));
      // Module body — editable paragraph matching body typography.
      children.push(new Paragraph({
        children: [run(esc(module.body), { size: ty.sizes.body })],
        spacing: { after: convertInchesToTwip(0.3) },
        line: 276, lineRule: 'auto',
      }));
    }
  }

  const marginTw = Math.round(convertInchesToTwip(pg.margin * MM_TO_IN));
  const doc = new Document({
    title: esc(project.name),
    sections: [{
      properties: {
        page: {
          size: a4Twips(orientation),
          margin: createPageMargin(marginTw, marginTw, marginTw, marginTw, marginTw, marginTw, 0),
        },
      },
      children,
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);
  return outputPath;
}
