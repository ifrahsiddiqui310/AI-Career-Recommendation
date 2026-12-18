import { toJSONSchema, type ZodType } from 'zod';
import {
  DeleteAccountInputSchema,
  LoginInputSchema,
  ProfileInputSchema,
  RegisterInputSchema,
  SimulationInputSchema,
  StudentInputSchema,
  FeedbackInputSchema,
  DegreeFitInputSchema,
} from '@tracepath/shared';

const schemaToJson = (schema: ZodType) => toJSONSchema(schema, { target: 'draft-7' });

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Tracepath API',
    version: '0.1.0',
    description: 'UOL program, skill, career, account, and saved-profile API.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': {
      get: {
        summary: 'Health and data version',
        responses: { '200': { description: 'Service health' } },
      },
    },
    '/programs': {
      get: { summary: 'List programs', responses: { '200': { description: 'Program catalogue' } } },
    },
    '/programs/{slug}': {
      get: {
        summary: 'Get a program and roadmap',
        parameters: [{ in: 'path', name: 'slug', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Program detail' },
          '404': { description: 'Not found' },
        },
      },
    },
    '/programs/{slug}/course-ideas': {
      get: {
        summary: 'Get clearly labeled, non-official course ideas excluded from roadmap and scoring',
        parameters: [{ in: 'path', name: 'slug', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Suggested course ideas and non-official notice' },
          '404': { description: 'Program not found' },
        },
      },
    },
    '/skills': {
      get: { summary: 'List skills', responses: { '200': { description: 'Skill ontology' } } },
    },
    '/skills/suggest': {
      post: {
        summary: 'Suggest ontology skills for user-confirmed free text',
        responses: {
          '200': { description: 'Candidate skill IDs and reasons' },
          '404': { description: 'Feature disabled' },
        },
      },
    },
    '/careers': {
      get: { summary: 'List careers', responses: { '200': { description: 'Career catalogue' } } },
    },
    '/careers/{slug}': {
      get: {
        summary: 'Get a career',
        parameters: [{ in: 'path', name: 'slug', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Career detail' }, '404': { description: 'Not found' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Create a student account',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } },
          },
        },
        responses: { '201': { description: 'Created' }, '409': { description: 'Duplicate email' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Start a session',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } },
        },
        responses: {
          '200': { description: 'Signed in' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'End the current session',
        responses: { '204': { description: 'Signed out' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get the current account',
        security: [{ sessionCookie: [] }],
        responses: {
          '200': { description: 'Current user' },
          '401': { description: 'Unauthenticated' },
        },
      },
      delete: {
        summary:
          'Permanently delete the current account, account-owned profile and recommendations, and linked feedback',
        security: [{ sessionCookie: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/DeleteAccountInput' } },
          },
        },
        responses: {
          '204': { description: 'Account and linked data deleted' },
          '401': { description: 'Unauthenticated or password confirmation failed' },
        },
      },
    },
    '/me/profile': {
      get: {
        summary: 'Get the saved account or anonymous profile',
        responses: {
          '200': { description: 'Saved profile' },
          '404': { description: 'No saved profile' },
        },
      },
      put: {
        summary: 'Save the account or anonymous profile',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProfileInput' } },
          },
        },
        responses: {
          '200': { description: 'Saved profile' },
          '400': { description: 'Invalid input' },
        },
      },
    },
    '/recommendations': {
      post: {
        summary: 'Rank careers and save a result snapshot',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/StudentInput' } },
          },
        },
        responses: {
          '201': { description: 'Ranked careers' },
          '400': { description: 'Invalid student input' },
        },
      },
    },
    '/degree-recommendations': {
      post: {
        summary:
          'Rank UOL programs by deterministic curriculum alignment with skills and interests',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/DegreeFitInput' } },
          },
        },
        responses: {
          '200': { description: 'Exploratory program matches with mapping-coverage warnings' },
          '400': { description: 'Invalid skills or interests' },
        },
      },
    },
    '/recommendations/{id}': {
      get: {
        summary: 'Reopen a saved recommendation',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Saved ranking' },
          '404': { description: 'Expired or not found' },
        },
      },
      delete: {
        summary: 'Delete a saved recommendation snapshot',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          '204': { description: 'Snapshot deleted' },
          '404': { description: 'Not found' },
        },
      },
    },
    '/recommendations/{id}/explain': {
      post: {
        summary: 'Explain one deterministic career result with a validated AI or template summary',
        responses: {
          '200': { description: 'Validated explanation and four-part plan' },
          '404': { description: 'Recommendation not found' },
        },
      },
    },
    '/recommendations/simulate': {
      post: {
        summary: 'Compute what-if match deltas',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/SimulationInput' } },
          },
        },
        responses: {
          '200': { description: 'Per-career deltas' },
          '400': { description: 'Invalid what-if action' },
        },
      },
    },
    '/feedback': {
      post: {
        summary: 'Save feedback on a career ranking',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: schemaToJson(FeedbackInputSchema) } },
        },
        responses: {
          '201': { description: 'Feedback saved' },
          '400': { description: 'Invalid feedback' },
        },
      },
    },
    '/admin/programs/import': {
      post: {
        summary: 'Validate, preview, or apply a program seed import',
        security: [{ sessionCookie: [] }],
        responses: {
          '200': { description: 'Validation diff or saved version' },
          '403': { description: 'Administrator access required' },
        },
      },
    },
    '/admin/course-skills': {
      get: {
        summary: 'List course-skill mappings',
        security: [{ sessionCookie: [] }],
        responses: { '200': { description: 'Mappings' } },
      },
      put: {
        summary: 'Update and optionally review mappings',
        security: [{ sessionCookie: [] }],
        responses: {
          '200': { description: 'Mappings saved and audit logged' },
          '403': { description: 'Administrator access required' },
        },
      },
    },
    '/admin/careers/{slug}': {
      put: {
        summary: 'Update a career profile',
        security: [{ sessionCookie: [] }],
        responses: {
          '200': { description: 'Career saved and audit logged' },
          '403': { description: 'Administrator access required' },
        },
      },
    },
    '/admin/data-report': {
      get: {
        summary: 'Read data completeness dashboard',
        security: [{ sessionCookie: [] }],
        responses: { '200': { description: 'Data completeness counts' } },
      },
    },
    '/admin/feedback': {
      get: {
        summary: 'Read feedback dashboard',
        security: [{ sessionCookie: [] }],
        responses: { '200': { description: 'Feedback aggregates and recent entries' } },
      },
    },
    '/admin/audit': {
      get: {
        summary: 'Read recent administrative edits',
        security: [{ sessionCookie: [] }],
        responses: { '200': { description: 'Audit entries' } },
      },
    },
  },
  components: {
    securitySchemes: { sessionCookie: { type: 'apiKey', in: 'cookie', name: 'tracepath_session' } },
    schemas: {
      RegisterInput: schemaToJson(RegisterInputSchema),
      LoginInput: schemaToJson(LoginInputSchema),
      DeleteAccountInput: schemaToJson(DeleteAccountInputSchema),
      ProfileInput: schemaToJson(ProfileInputSchema),
      StudentInput: schemaToJson(StudentInputSchema),
      DegreeFitInput: schemaToJson(DegreeFitInputSchema),
      SimulationInput: schemaToJson(SimulationInputSchema),
      FeedbackInput: schemaToJson(FeedbackInputSchema),
    },
  },
} as const;
