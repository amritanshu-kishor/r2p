// Shared document model (IR): the single source of truth consumed identically
// by the PDF and DOCX renderers. Content is never regenerated per format.
// Host-agent reasoning (idea fields) may be unresolved; the model keeps them
// as-is so renderers qualify rather than invent.
import { validate } from './schema.mjs';
import { DESIGN_TOKENS } from './design.mjs';
import { evidenceSummary } from './evidence.mjs';

export const PITCH_SCHEMA_VERSION = '1.0.0';

export const PITCH_MODEL_SCHEMA = {
  $id: 'https://r2p.dev/schema/pitch-model',
  $version: PITCH_SCHEMA_VERSION,
  type: 'object',
  required: ['schemaVersion', 'project', 'audience', 'design', 'narrative', 'pages', 'claims', 'review'],
  properties: {
    schemaVersion: { type: 'string', const: PITCH_SCHEMA_VERSION },
    generatedAt: { type: 'string' },
    project: {
      type: 'object',
      required: ['name', 'kind', 'source'],
      properties: {
        name: { type: 'string', minLength: 1 },
        kind: { type: 'string', enum: ['application', 'library', 'cli', 'frontend', 'backend', 'full-stack', 'monorepo', 'unknown'] },
        description: { type: ['string', 'null'] },
        source: { type: 'string', minLength: 1 },
      },
      additionalProperties: false,
    },
    workspace: {
      type: 'object',
      required: ['root', 'fileCount', 'monorepo', 'languages'],
      properties: {
        root: { type: 'string', minLength: 1 },
        fileCount: { type: 'integer', min: 0 },
        dirCount: { type: 'integer', min: 0 },
        monorepo: { type: 'boolean' },
        languages: { type: 'array', items: { type: 'string' } },
        frameworks: { type: 'array', items: { type: 'string' } },
        entryPoints: { type: 'array', items: { type: 'string' } },
      },
      additionalProperties: false,
    },
    audience: { type: 'string', minLength: 1 },
    audienceProfile: { type: ['object', 'null'] },
    design: { type: 'object' },
    narrative: {
      type: 'array',
      items: {
        type: 'object',
        required: ['key', 'title', 'body', 'kind'],
        properties: {
          key: { type: 'string', minLength: 1 },
          title: { type: 'string', minLength: 1 },
          body: { type: 'string', minLength: 1 },
          kind: { type: 'string', enum: ['fact', 'inference', 'mixed'] },
          evidence: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    },
    pages: {
      type: 'array',
      items: {
        type: 'object',
        required: ['page', 'orientation', 'purpose', 'headline', 'modules'],
        properties: {
          page: { type: 'integer', min: 1 },
          orientation: { type: 'string', enum: ['portrait', 'landscape'] },
          purpose: { type: 'string', minLength: 1 },
          headline: { type: 'string', minLength: 1 },
          modules: { type: 'array', items: { type: 'string' } },
          priority: { type: ['string', 'null'] },
          pageBreak: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    },
    pageCount: { type: 'integer', min: 1, max: 9 },
    orientation: { type: 'string', enum: ['portrait', 'landscape'] },
    claims: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'claim', 'source', 'category', 'verificationStatus'],
        properties: {
          id: { type: 'string', minLength: 1 },
          claim: { type: 'string', minLength: 1 },
          source: { type: 'string', minLength: 1 },
          location: { type: ['string', 'null'] },
          category: {
            type: 'string',
            enum: ['repository', 'source-code', 'configuration', 'test', 'runtime', 'documentation', 'user-provided'],
          },
          verificationStatus: {
            type: 'string',
            enum: ['source-inspected', 'test-backed', 'not-verified', 'user-provided'],
          },
          limitations: { type: 'array', items: { type: 'string' } },
          relevance: { type: 'string' },
        },
        additionalProperties: false,
      },
    },
    featureClassifications: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'classification'],
        properties: {
          name: { type: 'string', minLength: 1 },
          classification: {
            type: 'string',
            enum: ['Verified', 'Implemented', 'Partial', 'Mocked', 'Planned', 'Unknown'],
          },
          note: { type: ['string', 'null'] },
        },
        additionalProperties: false,
      },
    },
    uncertainties: { type: 'array', items: { type: 'string' } },
    limitations: { type: 'array', items: { type: 'string' } },
    review: {
      type: 'object',
      required: ['state'],
      properties: {
        state: { type: 'string', enum: ['proposed', 'revised', 'approved', 'rejected'] },
        approvedAt: { type: ['string', 'null'] },
        approvedBy: { type: ['string', 'null'] },
        revisions: { type: 'array', items: { type: 'object' } },
      },
      additionalProperties: false,
    },
  },
  additionalProperties: false,
};

export function validatePitchModel(model) {
  return validate(model, PITCH_MODEL_SCHEMA);
}

// Build the shared document model (IR) from Phase-1 analysis outputs.
export function buildPitchModel({
  discovery, evidence, classifiers, idea, audience, profile,
  narrative, pagePlan, design, uncertainties, limitations, review,
}) {
  const pageCount = pagePlan && pagePlan.pageCount ? pagePlan.pageCount : 6;
  const model = {
    schemaVersion: PITCH_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    project: {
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
      languages: discovery.languages || [],
      frameworks: discovery.frameworks || [],
      entryPoints: discovery.entryPoints || [],
    },
    audience,
    audienceProfile: profile || null,
    design: DESIGN_TOKENS,
    narrative: (narrative && narrative.modules || []).map((m) => ({
      key: m.key,
      title: m.title,
      body: m.body,
      kind: m.kind,
      evidence: Array.isArray(m.evidence) ? m.evidence : [],
    })),
    pages: (pagePlan && pagePlan.pages || []).map((p) => ({
      page: p.page,
      orientation: p.orientation,
      purpose: p.purpose,
      headline: p.headline,
      modules: Array.isArray(p.modules) ? p.modules : [],
      priority: p.priority || null,
      pageBreak: p.page < pageCount,
    })),
    pageCount,
    orientation: pagePlan && pagePlan.orientation ? pagePlan.orientation : DESIGN_TOKENS.page.orientation,
    claims: (evidence || []).map((e) => ({
      id: e.id,
      claim: e.claim,
      source: e.source,
      location: e.location,
      category: e.category,
      verificationStatus: e.verificationStatus,
      limitations: Array.isArray(e.limitations) ? e.limitations : [],
      relevance: e.relevance,
    })),
    featureClassifications: (classifiers || []).map((c) => ({
      name: c.name,
      classification: c.classification,
      note: c.note || null,
    })),
    uncertainties: uncertainties || [],
    limitations: limitations || [],
    review: review || { state: 'proposed' },
  };
  return model;
}

// Summary statistics for the generation report.
export function pitchModelSummary(model) {
  const verified = model.featureClassifications.filter((c) => c.classification === 'Verified').length;
  const implemented = model.featureClassifications.filter((c) => c.classification === 'Implemented').length;
  return {
    schemaVersion: model.schemaVersion,
    pageCount: model.pageCount,
    audience: model.audience,
    narrativeModules: model.narrative.length,
    pages: model.pages.length,
    evidence: model.claims.length,
    evidenceSummary: evidenceSummary(model.claims),
    classifications: { verified, implemented, total: model.featureClassifications.length },
    reviewState: model.review.state,
  };
}
