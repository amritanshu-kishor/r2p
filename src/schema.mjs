// Versioned blueprint contract (section 16) and a strict validator with
// path-annotated errors. Extensible for future PDF / DOCX generation.
export const SCHEMA_VERSION = '1.0.0';

export const BLUEPRINT_SCHEMA = {
  $id: 'https://r2p.dev/schema/blueprint',
  $version: SCHEMA_VERSION,
  type: 'object',
  required: [
    'schemaVersion', 'projectIdentity', 'workspace', 'technologyStack',
    'productInterpretation', 'centralMessage', 'problemAndSolution',
    'audienceAndPositioning', 'evidence', 'featureClassifications',
    'narrativeModules', 'pagePlan', 'designDirection', 'review',
  ],
  properties: {
    schemaVersion: { type: 'string', const: SCHEMA_VERSION },
    generatedAt: { type: 'string' },
    projectIdentity: {
      type: 'object',
      required: ['name', 'kind'],
      properties: {
        name: { type: 'string', minLength: 1 },
        kind: { type: 'string', enum: ['application', 'library', 'cli', 'frontend', 'backend', 'full-stack', 'monorepo', 'unknown'] },
        description: { type: ['string', 'null'] },
        source: { type: 'string' },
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
        projectRoots: { type: 'array', items: { type: 'string' } },
        languages: { type: 'array', items: { type: 'string' } },
        frameworks: { type: 'array', items: { type: 'string' } },
        readme: { type: ['string', 'null'] },
        entryPoints: { type: 'array', items: { type: 'string' } },
      },
      additionalProperties: false,
    },
    technologyStack: {
      type: 'object',
      properties: {
        languages: { type: 'array', items: { type: 'string' } },
        frameworks: { type: 'array', items: { type: 'string' } },
        packageManagers: { type: 'array', items: { type: 'string' } },
        databases: { type: 'array', items: { type: 'string' } },
        deployment: { type: 'array', items: { type: 'string' } },
      },
      additionalProperties: false,
    },
    productInterpretation: {
      type: 'object',
      properties: {
        whatItIs: { type: ['string', 'null'] },
        problemItSolves: { type: ['string', 'null'] },
        intendedUsers: { type: ['string', 'null'] },
        proposedSolution: { type: ['string', 'null'] },
        valueProposition: { type: ['string', 'null'] },
        architecture: { type: ['string', 'null'] },
        distinguishingCapabilities: { type: 'array', items: { type: 'string' } },
        currentLimitations: { type: 'array', items: { type: 'string' } },
        apparentFutureDirection: { type: ['string', 'null'] },
      },
      additionalProperties: false,
    },
    centralMessage: { type: 'object' },
    problemAndSolution: {
      type: 'object',
      properties: {
        problem: { type: ['string', 'null'] },
        solution: { type: ['string', 'null'] },
        evidenceRefs: { type: 'array', items: { type: 'string' } },
      },
      additionalProperties: false,
    },
    audienceAndPositioning: {
      type: 'object',
      required: ['audience'],
      properties: {
        audience: { type: 'string', minLength: 1 },
        positioning: { type: 'string' },
        narrativePriorities: { type: 'array', items: { type: 'string' } },
        terminology: { type: 'string' },
        technicalDepth: { type: 'string' },
        closingMessage: { type: 'string' },
      },
      additionalProperties: false,
    },
    evidence: {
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
    narrativeModules: {
      type: 'array',
      items: {
        type: 'object',
        required: ['key', 'title', 'body', 'kind'],
        properties: {
          key: { type: 'string', minLength: 1 },
          title: { type: 'string', minLength: 1 },
          body: { type: 'string', minLength: 1 },
          evidence: { type: 'array', items: { type: 'string' } },
          kind: { type: 'string', enum: ['fact', 'inference', 'mixed'] },
        },
        additionalProperties: false,
      },
    },
    pagePlan: {
      type: 'object',
      required: ['pageCount', 'orientation', 'pages'],
      properties: {
        pageCount: { type: 'integer', min: 1, max: 9 },
        orientation: { type: 'string', enum: ['portrait', 'landscape'] },
        selectionMethod: { type: 'string', enum: ['user-chosen', 'recommended-confirmed'] },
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
              priority: { type: 'string' },
            },
            additionalProperties: false,
          },
        },
      },
      additionalProperties: false,
    },
    designDirection: {
      type: 'object',
      properties: {
        philosophy: { type: 'string' },
        paletteSource: {
          type: 'string',
          enum: ['product-colours', 'product-assets', 'editorial-palette', 'user-provided'],
        },
        orientation: { type: 'string', enum: ['portrait', 'landscape'] },
        typography: { type: 'string' },
        visualRequirements: { type: 'array', items: { type: 'string' } },
        diagramSpecs: { type: 'array', items: { type: 'object' } },
        chartSpecs: { type: 'array', items: { type: 'object' } },
      },
      additionalProperties: false,
    },
    themeSelection: { type: 'object' },
    sourceReferences: {
      type: 'array',
      items: { type: 'object', required: ['ref', 'path'], properties: { ref: { type: 'string' }, path: { type: 'string' } }, additionalProperties: false },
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

export function validate(instance, schema = BLUEPRINT_SCHEMA, path = '') {
  const errors = [];
  validateNode(instance, schema, path, errors);
  return { valid: errors.length === 0, errors };
}

function validateNode(value, schema, path, errors) {
  if (schema.const !== undefined && value !== schema.const) {
    errors.push({ path: path || '(root)', message: `must be constant ${JSON.stringify(schema.const)}`, got: value });
    return;
  }
  const type = schema.type;
  if (type) {
    if (!checkType(value, type)) {
      errors.push({ path: path || '(root)', message: `must be of type ${type}`, got: typeof value });
      return; // cannot descend into a wrong-typed value
    }
  }
  if (type === 'object' && value !== null && !Array.isArray(value)) {
    validateObject(value, schema, path, errors);
  } else if (type === 'array' && Array.isArray(value)) {
    validateArray(value, schema, path, errors);
  }
  if (schema.enum !== undefined && !schema.enum.includes(value)) {
    errors.push({ path: path || '(root)', message: `must be one of ${schema.enum.join(', ')}`, got: value });
  }
  if (typeof schema.minLength === 'number' && typeof value === 'string' && value.length < schema.minLength) {
    errors.push({ path, message: `must be at least ${schema.minLength} characters`, got: value });
  }
  if (typeof schema.min === 'number' && typeof value === 'number' && value < schema.min) {
    errors.push({ path, message: `must be >= ${schema.min}`, got: value });
  }
  if (typeof schema.max === 'number' && typeof value === 'number' && value > schema.max) {
    errors.push({ path, message: `must be <= ${schema.max}`, got: value });
  }
}

function checkType(value, type) {
  const types = Array.isArray(type) ? type : [type];
  return types.some((t) => checkSingle(value, t));
}

function checkSingle(value, type) {
  if (type === 'string') return typeof value === 'string';
  if (type === 'number') return typeof value === 'number' && isFinite(value);
  if (type === 'integer') return Number.isInteger(value);
  if (type === 'boolean') return typeof value === 'boolean';
  if (type === 'array') return Array.isArray(value);
  if (type === 'object') return value !== null && !Array.isArray(value);
  if (type === 'null') return value === null;
  return true;
}

function validateObject(value, schema, path, errors) {
  const required = schema.required || [];
  for (const key of required) {
    if (!(key in value)) {
      errors.push({ path: path ? `${path}.${key}` : key, message: 'is required', got: undefined });
    }
  }
  const props = schema.properties || {};
  const ownKeys = Object.keys(value);
  for (const key of ownKeys) {
    const fullPath = path ? `${path}.${key}` : key;
    if (key in props) {
      validateNode(value[key], props[key], fullPath, errors);
    } else if (schema.additionalProperties === false) {
      errors.push({ path: fullPath, message: 'additional property not allowed', got: value[key] });
    }
  }
}

function validateArray(value, schema, path, errors) {
  const itemSchema = schema.items;
  if (!itemSchema) return;
  for (let i = 0; i < value.length; i++) {
    validateNode(value[i], itemSchema, path ? `${path}[${i}]` : `[${i}]`, errors);
  }
}

export function validateBlueprint(blueprint) {
  return validate(blueprint);
}
