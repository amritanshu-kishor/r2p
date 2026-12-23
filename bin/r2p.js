#!/usr/bin/env node
import { createWorkspace } from '../src/security.mjs';
import { discover } from '../src/discovery.mjs';
import { createEvidence, CATEGORY, VERIFICATION, evidenceSummary } from '../src/evidence.mjs';
import { classifyFeatures, auditSummary } from '../src/classification.mjs';
import { interpretProduct, centralIdea, unresolvedFields } from '../src/understanding.mjs';
import { recommendAudiences, audienceProfile, isValidAudience } from '../src/audience.mjs';
import { assembleNarrative, MODULES } from '../src/storytelling.mjs';
import {
  recommendPageCount, validPageCount, defaultPageCount, pageOrientation, planPages,
} from '../src/pageplanning.mjs';
import { createReview, reviewPayload, isApproved, approveReview } from '../src/review.mjs';
import { validateBlueprint, SCHEMA_VERSION } from '../src/schema.mjs';
import { buildPitchModel, validatePitchModel, pitchModelSummary } from '../src/pitch-model.mjs';
import { renderPdf } from '../src/pdf.mjs';
import { renderDocx } from '../src/docx.mjs';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const EXIT = { OK: 0, ERROR: 1 };

function fail(message, code = EXIT.ERROR) {
  console.error(`r2p: ${message}`);
  process.exit(code);
}

function parseFlags(args, defaults) {
  const parsed = { ...defaults, _: [] };
  let i = 0;
  while (i < args.length) {
    const a = args[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      if (key in defaults && typeof defaults[key] === 'boolean') {
        parsed[key] = true;
      } else if (key in defaults) {
        parsed[key] = args[++i];
      } else {
        fail(`Unknown option: ${a}`);
      }
    } else {
      parsed._.push(a);
    }
    i++;
  }
  return parsed;
}

function readJsonFile(file) {
  if (!existsSync(file)) fail(`File not found: ${file}`);
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch (err) {
    fail(`Invalid JSON in ${file}: ${err.message}`);
  }
}

// Build evidence items from a discovery result. Source-inspected only (no runtime).
function buildEvidence(discovery) {
  const evidence = [];
  const add = ({ claim, source, category, verificationStatus, limitations, relevance }) => {
    evidence.push(createEvidence({ claim, source, category, verificationStatus, limitations, relevance }));
  };

  add({
    claim: `Repository contains ${discovery.fileCount} files across ${discovery.dirCount} directories.`,
    source: discovery.root,
    category: CATEGORY.REPOSITORY,
    verificationStatus: VERIFICATION.SOURCE_INSPECTED,
    relevance: 'repository',
  });
  if (discovery.readme) {
    add({
      claim: `README present: ${discovery.readme}.`,
      source: discovery.readme,
      category: CATEGORY.DOCUMENTATION,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      relevance: 'product-identity',
    });
  } else {
    add({
      claim: 'No README found; product identity is inferred from source only.',
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      limitations: ['No README to anchor product identity'],
      relevance: 'product-identity',
    });
  }
  for (const lang of discovery.languages || []) {
    add({
      claim: `Language detected: ${lang}.`,
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      relevance: 'architecture',
    });
  }
  for (const fw of discovery.frameworks || []) {
    add({
      claim: `Framework detected: ${fw}.`,
      source: discovery.root,
      category: CATEGORY.REPOSITORY,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      relevance: 'architecture',
    });
  }
  for (const ep of discovery.entryPoints || []) {
    add({
      claim: `Application entry point detected: ${ep}.`,
      source: ep,
      category: CATEGORY.SOURCE_CODE,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      relevance: 'solution',
    });
  }
  for (const t of (discovery.categories && discovery.categories.tests || []).slice(0, 20)) {
    add({
      claim: `Test file present: ${t}.`,
      source: t,
      category: CATEGORY.TEST,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      relevance: 'validation',
    });
  }
  for (const c of (discovery.categories && discovery.categories.config || []).slice(0, 20)) {
    add({
      claim: `Configuration file present: ${c}.`,
      source: c,
      category: CATEGORY.CONFIGURATION,
      verificationStatus: VERIFICATION.SOURCE_INSPECTED,
      relevance: 'architecture',
    });
  }
  return evidence;
}

// Derive auditable features from discovery + idea capabilities.
function deriveFeatures(discovery, idea) {
  const features = [];
  for (const ep of discovery.entryPoints || []) {
    features.push({ name: `Entry point: ${ep}`, evidence: [] });
  }
  for (const cap of idea.capabilities || []) {
    features.push({ name: `Capability: ${cap}`, evidence: [] });
  }
  if (!features.length) {
    features.push({ name: 'Core product functionality', evidence: [] });
  }
  return features;
}

function buildDesignDirection(pageCount, audience, idea) {
  const hasProductColours = idea.capabilities && idea.capabilities.some(
    (c) => /color|colour|brand|theme/i.test(c));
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

function buildBlueprint({ discovery, evidence, classifiers, idea, audience, profile,
                          narrative, pagePlan, design, review, uncertainties, limitations }) {
  const verified = classifiers.filter((c) => c.classification === 'Verified').length;
  const implemented = classifiers.filter((c) => c.classification === 'Implemented').length;
  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    projectIdentity: {
      name: typeof idea.productName === 'string' ? idea.productName : 'Unnamed project',
      kind: discovery.monorepo ? 'monorepo' : 'application',
      description: typeof idea.problem === 'string' ? idea.problem : null,
      source: discovery.root,
    },
    workspace: {
      root: discovery.root,
      fileCount: discovery.fileCount,
      dirCount: discovery.dirCount,
      monorepo: discovery.monorepo,
      projectRoots: discovery.projectRoots || [],
      languages: discovery.languages || [],
      frameworks: discovery.frameworks || [],
      readme: discovery.readme || null,
      entryPoints: discovery.entryPoints || [],
    },
    technologyStack: {
      languages: discovery.languages || [],
      frameworks: discovery.frameworks || [],
      packageManagers: [],
      databases: [],
      deployment: [],
    },
    productInterpretation: {
      whatItIs: typeof idea.productName === 'string' ? idea.productName : null,
      problemItSolves: typeof idea.problem === 'string' ? idea.problem : null,
      intendedUsers: typeof idea.users === 'string' ? idea.users : (Array.isArray(idea.users) ? idea.users.join(', ') : null),
      proposedSolution: typeof idea.solution === 'string' ? idea.solution : null,
      valueProposition: typeof idea.valueProposition === 'string' ? idea.valueProposition : null,
      architecture: typeof idea.architecture === 'string' ? idea.architecture : null,
      distinguishingCapabilities: idea.capabilities || [],
      currentLimitations: idea.limitations || [],
      apparentFutureDirection: typeof idea.futureDirection === 'string' ? idea.futureDirection : null,
    },
    centralMessage: {
      audience,
      message: typeof idea.valueProposition === 'string' ? idea.valueProposition : null,
    },
    problemAndSolution: {
      problem: typeof idea.problem === 'string' ? idea.problem : null,
      solution: typeof idea.solution === 'string' ? idea.solution : null,
      evidenceRefs: evidence.filter((e) => e.relevance === 'problem' || e.relevance === 'solution').map((e) => e.id),
    },
    audienceAndPositioning: {
      audience,
      positioning: profile.terminology,
      narrativePriorities: profile.priority,
      terminology: profile.terminology,
      technicalDepth: profile.depth,
      closingMessage: profile.closing,
    },
    evidence,
    featureClassifications: classifiers.map((c) => ({
      name: c.name,
      classification: c.classification,
      note: c.note || null,
    })),
    narrativeModules: narrative.modules.map((m) => ({
      key: m.key,
      title: m.title,
      body: m.body,
      evidence: m.evidence,
      kind: m.kind,
    })),
    pagePlan: {
      pageCount: pagePlan.pageCount,
      orientation: pagePlan.orientation,
      selectionMethod: pagePlan.selectionMethod || 'user-chosen',
      pages: pagePlan.pages,
    },
    designDirection: design,
    themeSelection: {},
    sourceReferences: evidence.map((e) => ({ ref: e.id, path: e.source })),
    uncertainties: uncertainties || [],
    limitations: limitations || [],
    review: review,
  };
}

// Resolve the page-count decision (section 12): user-chosen integer 1-9, or
// 'recommend', which runs a lightweight discovery pass to recommend a count.
function resolvePageCount(root, pagesArg) {
  if (pagesArg === 'recommend') {
    const ws = createWorkspace(root);
    const pre = discover(ws.root);
    return recommendPageCount(pre, []);
  }
  if (!validPageCount(pagesArg)) {
    fail(`Invalid page count: ${pagesArg}. Must be an integer 1-9, or 'recommend'.`);
  }
  return Number(pagesArg);
}

// Shared analysis used by both review and blueprint: discovery, evidence,
// product understanding, feature classification, narrative, page plan and
// design direction. Kept in one place so the two commands cannot diverge.
function analyzeWorkspace(root, pageCount, audienceArg) {
  const ws = createWorkspace(root);
  const discovery = discover(ws.root);
  const evidence = buildEvidence(discovery);

  const interpreted = interpretProduct({ discovery, evidence });
  const idea = centralIdea({
    productName: { status: 'unresolved', kind: 'inference' },
    problem: { status: 'unresolved', kind: 'inference' },
    solution: { status: 'unresolved', kind: 'inference' },
    users: { status: 'unresolved', kind: 'inference' },
    valueProposition: { status: 'unresolved', kind: 'inference' },
    architecture: { status: 'unresolved', kind: 'inference' },
    futureDirection: { status: 'unresolved', kind: 'inference' },
  });

  const audiences = isValidAudience(audienceArg) ? [audienceArg] : recommendAudiences(discovery, []);
  const audience = audiences[0] || 'general';
  const profile = audienceProfile(audience);

  const features = deriveFeatures(discovery, idea);
  const classifiers = classifyFeatures(features);
  const narrative = assembleNarrative({ idea, classifiers, evidence, audience, discovery });
  const pagePlan = planPages({ pageCount, audience, narrative, classifiers, idea });
  const design = buildDesignDirection(pageCount, audience, idea);

  return { discovery, evidence, interpreted, idea, audiences, audience, profile,
    classifiers, narrative, pagePlan, design };
}

function cmdDiscover(root) {
  const ws = createWorkspace(root);
  const result = discover(ws.root);
  console.log(JSON.stringify({ ok: true, discovery: result }, null, 2));
  return EXIT.OK;
}

function cmdReview(root, pagesArg, audienceArg) {
  const pageCount = resolvePageCount(root, pagesArg);
  const selectionMethod = pagesArg === 'recommend' ? 'recommended-confirmed' : 'user-chosen';
  if (pagesArg === 'recommend') {
    const ws = createWorkspace(root);
    const pre = discover(ws.root);
    console.error(`r2p: recommended page count: ${pageCount} (Option B). Confirm with --pages ${pageCount}.`);
  }

  const { discovery, evidence, interpreted, idea, audiences, audience, profile,
    classifiers, narrative, pagePlan, design } = analyzeWorkspace(root, pageCount, audienceArg);

  const unresolved = unresolvedFields(idea);
  const uncertainties = [];
  if (interpreted.ambiguous) uncertainties.push('Product identity could not be established from a README; inferred from source only.');
  if (unresolved.length) uncertainties.push(`Unresolved product fields: ${unresolved.join(', ')}.`);
  const limitations = [
    'Analysis is static source inspection only; no runtime behaviour is verified.',
    'Feature classifications reflect available source and test evidence, not executed behaviour.',
  ];
  const audit = auditSummary(classifiers);

  const review = reviewPayload({
    findings: interpreted,
    stack: discovery,
    architecture: { entryPoints: discovery.entryPoints, languages: discovery.languages, frameworks: discovery.frameworks },
    idea,
    problemSolution: { problem: idea.problem, solution: idea.solution },
    audit,
    evidence,
    positioning: profile,
    audiences,
    storyline: narrative.modules,
    pagePlan,
    design,
    uncertainties,
  });

  console.log(JSON.stringify({ ok: true, pageCount, selectionMethod, audience, review }, null, 2));
  return EXIT.OK;
}

function cmdBlueprint(root, pagesArg, audienceArg, approve, outFile) {
  if (!approve) {
    fail('Blueprint generation requires user approval. Pass --approve after a review has been approved.', EXIT.ERROR);
  }
  const pageCount = resolvePageCount(root, pagesArg);
  if (pagesArg === 'recommend') {
    console.error(`r2p: auto-recommended page count: ${pageCount}.`);
  }

  const { discovery, evidence, interpreted, idea, audiences, audience, profile,
    classifiers, narrative, pagePlan, design } = analyzeWorkspace(root, pageCount, audienceArg);

  const uncertainties = [];
  if (interpreted.ambiguous) uncertainties.push('Product identity inferred from source only (no README).');
  const limitations = [
    'Static source inspection only; no runtime behaviour verified.',
  ];

  const review = approveReview(createReview({ state: 'approved' }), { by: 'user', at: new Date().toISOString() });

  const blueprint = buildBlueprint({
    discovery, evidence, classifiers, idea, audience, profile,
    narrative, pagePlan, design, review,
    uncertainties, limitations,
  });

  const validation = validateBlueprint(blueprint);
  if (!validation.valid) {
    fail(`Blueprint failed schema validation:\n${validation.errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}`);
  }

  const output = JSON.stringify({ ok: true, blueprint }, null, 2);
  if (outFile) writeFileSync(outFile, output);
  console.log(output);
  return EXIT.OK;
}

// r2p pdf pitch <root> [--pages N|recommend] [--audience X] [--mode auto|review] [--output dir] [--approve]
// Primary command: builds the shared pitch model once, validates it, then renders
// both pitch.pdf and pitch.docx (and supporting evidence/report artifacts) from it.
async function cmdPdfPitch(root, pagesArg, audienceArg, modeArg, outputDir, approve) {
  if (modeArg !== 'auto' && modeArg !== 'review') {
    fail(`Invalid mode: ${modeArg}. Must be 'auto' or 'review'.`);
  }
  if (modeArg === 'review' && !approve) {
    fail('Review mode requires user approval. Pass --approve to sign off and persist the review.');
  }

  const pageCount = resolvePageCount(root, pagesArg);
  if (pagesArg === 'recommend') {
    console.error(`r2p: recommended page count: ${pageCount}.`);
  }

  const { discovery, evidence, interpreted, idea, audiences, audience, profile,
    classifiers, narrative, pagePlan, design } = analyzeWorkspace(root, pageCount, audienceArg);

  const uncertainties = [];
  if (interpreted.ambiguous) uncertainties.push('Product identity inferred from source only (no README).');
  const limitations = [
    'Static source inspection only; no runtime behaviour verified.',
  ];

  const review = approveReview(createReview({ state: 'approved' }), { by: 'user', at: new Date().toISOString() });

  const model = buildPitchModel({
    discovery, evidence, classifiers, idea, audience, profile,
    narrative, pagePlan, design,
    uncertainties, limitations, review,
  });

  const validation = validatePitchModel(model);
  if (!validation.valid) {
    fail(`Pitch model failed schema validation:\n${validation.errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}`);
  }

  mkdirSync(outputDir, { recursive: true });

  // Persist the approval genuinely on disk (review mode), never simulated.
  if (modeArg === 'review') {
    writeFileSync(join(outputDir, 'review-approved.json'), JSON.stringify({
      state: 'approved', approvedBy: 'user',
      approvedAt: new Date().toISOString(),
    }, null, 2));
  }

  // Render both formats from the single shared model; never regenerate content.
  const pdfPath = join(outputDir, 'pitch.pdf');
  const docxPath = join(outputDir, 'pitch.docx');
  await renderPdf(model, pdfPath);
  await renderDocx(model, docxPath);

  writeFileSync(join(outputDir, 'pitch-model.json'), JSON.stringify(model, null, 2));
  writeFileSync(join(outputDir, 'evidence.json'), JSON.stringify({
    ok: true, evidence, summary: evidenceSummary(evidence),
  }, null, 2));

  const report = {
    project: model.project, audience, mode: modeArg,
    pageCount: model.pageCount,
    evidence: evidenceSummary(evidence),
    qa: { modelValid: validation.valid },
    exports: { pdf: pdfPath, docx: docxPath },
  };
  writeFileSync(join(outputDir, 'generation-report.json'), JSON.stringify(report, null, 2));

  console.log(JSON.stringify({
    ok: true, model: pitchModelSummary(model), mode: modeArg,
    exports: { pdf: pdfPath, docx: docxPath }, dir: outputDir,
  }, null, 2));
  return EXIT.OK;
}

function cmdValidate(file) {
  const data = readJsonFile(file);
  // Accept either a raw blueprint or the CLI wrapper { ok, blueprint }.
  const blueprint = data && data.blueprint !== undefined ? data.blueprint : data;
  const validation = validateBlueprint(blueprint);
  console.log(JSON.stringify({
    ok: validation.valid,
    schemaVersion: SCHEMA_VERSION,
    errors: validation.errors,
  }, null, 2));
  return validation.valid ? EXIT.OK : EXIT.ERROR;
}

export default function cli(args) {
  const command = args[0];
  switch (command) {
    case 'discover': {
      const root = args[1] || process.cwd();
      return cmdDiscover(root);
    }
    case 'review': {
      const parsed = parseFlags(args.slice(1), {
        pages: 'recommend',
        audience: null,
      });
      const pages = parsed.pages === 'recommend' ? 'recommend' : Number(parsed.pages);
      return cmdReview(parsed._.length ? parsed._[0] : process.cwd(), pages, parsed.audience);
    }
    case 'blueprint': {
      const parsed = parseFlags(args.slice(1), {
        pages: 'recommend',
        audience: null,
        approve: false,
        out: null,
      });
      const pages = parsed.pages === 'recommend' ? 'recommend' : Number(parsed.pages);
      return cmdBlueprint(parsed._.length ? parsed._[0] : process.cwd(), pages, parsed.audience, parsed.approve, parsed.out);
    }
    case 'pdf': {
      const parsed = parseFlags(args.slice(2), {
        pages: 'recommend',
        audience: null,
        mode: 'auto',
        output: 'r2p-output',
        approve: false,
      });
      const pages = parsed.pages === 'recommend' ? 'recommend' : Number(parsed.pages);
      return cmdPdfPitch(parsed._.length ? parsed._[0] : process.cwd(), pages, parsed.audience, parsed.mode, parsed.output, parsed.approve);
    }
    case 'validate': {
      const file = args[1];
      if (!file) fail('Usage: r2p validate <blueprint.json>');
      return cmdValidate(file);
    }
    case 'help':
    case '--help':
    case '-h':
    default:
      console.log(`Usage: r2p <command> [args]

Commands:
  discover <root>              Secure workspace discovery -> findings JSON
  review <root> [--pages N|recommend] [--audience X]  Build review payload (page-count decision first)
  blueprint <root> --pages N --audience X --approve [--out file]  Generate validated blueprint (requires approval)
  validate <blueprint.json>    Validate a blueprint against the schema
  pdf pitch <root> [--pages N|recommend] [--audience X] [--mode auto|review] [--output dir] [--approve]
                                        Render pitch.pdf and pitch.docx from the shared pitch model

Audiences: investors, competition-judges, clients, technical-evaluators, academic-evaluators, general
Page count: integer 1-9
`);
      return command ? EXIT.OK : EXIT.OK;
  }
}

const mainFile = process.argv[1] || '';
if (mainFile.includes('r2p.js')) {
  Promise.resolve(cli(process.argv.slice(2))).then((code) => process.exit(code)).catch((err) => {
    console.error(`r2p: ${err.message}`);
    process.exit(EXIT.ERROR);
  });
}
