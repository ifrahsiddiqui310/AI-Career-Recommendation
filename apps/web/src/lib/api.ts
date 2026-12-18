import { z, type ZodType } from 'zod';
import {
  CareerSchema,
  CourseIdeasResponseSchema,
  DegreeFitInputSchema,
  DegreeFitResponseSchema,
  ExplanationSchema,
  FeatureFlagsSchema,
  ProgramSeedSchema,
  SkillSchema,
} from '@tracepath/shared';

// Production builds default to the same-origin path that Vercel rewrites to the
// Railway API, so a missing VITE_API_BASE cannot point visitors at localhost.
const base =
  import.meta.env.VITE_API_BASE ??
  (import.meta.env.PROD ? '/api/v1' : 'http://localhost:4000/api/v1');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 0,
    readonly code = 'NETWORK_ERROR',
  ) {
    super(message);
  }
}

async function requestJson<T>(path: string, schema: ZodType<T>, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      ...init,
      credentials: 'include',
      headers: { Accept: 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError(
      "We couldn't reach Tracepath. Your answers are saved on this device; try again in a moment.",
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsedError = z
      .object({ error: z.object({ message: z.string(), code: z.string() }) })
      .safeParse(body);
    throw new ApiError(
      parsedError.success ? parsedError.data.error.message : 'The request could not be completed.',
      response.status,
      parsedError.success ? parsedError.data.error.code : 'API_ERROR',
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new ApiError(
      'The server returned data Tracepath could not read.',
      response.status,
      'INVALID_RESPONSE',
    );
  return parsed.data;
}

export type Program = z.infer<typeof ProgramSeedSchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type Career = z.infer<typeof CareerSchema>;
export type DegreeFitInput = z.infer<typeof DegreeFitInputSchema>;
export type DegreeFitRecommendation = z.infer<typeof DegreeFitResponseSchema>;
export const programsSchema = z.array(ProgramSeedSchema);
export const skillsSchema = z.array(SkillSchema);
export const careersSchema = z.array(CareerSchema);

export const getPrograms = () => requestJson('/programs', programsSchema);
export const getProgram = (slug: string) =>
  requestJson(`/programs/${encodeURIComponent(slug)}`, ProgramSeedSchema);
export const getCourseIdeas = (slug: string) =>
  requestJson(`/programs/${encodeURIComponent(slug)}/course-ideas`, CourseIdeasResponseSchema);
export const getSkills = () => requestJson('/skills', skillsSchema);
export const getCareers = () => requestJson('/careers', careersSchema);
export const getCareer = (slug: string) =>
  requestJson(`/careers/${encodeURIComponent(slug)}`, CareerSchema);
export type FeatureFlags = z.infer<typeof FeatureFlagsSchema>;
export const getFeatures = () => requestJson('/features', FeatureFlagsSchema);
export const recommendDegrees = (input: DegreeFitInput) =>
  requestJson('/degree-recommendations', DegreeFitResponseSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

export interface StudentInput {
  programSlug: string;
  currentSemester: number;
  courseStatus: Record<string, 'completed' | 'in_progress' | 'planned' | 'skipped'>;
  selectedElectives: string[];
  gradeBand?: Record<string, 'A' | 'B' | 'C' | 'D'> | undefined;
  selfSkills: {
    skillId: string;
    level: 'aware' | 'working' | 'strong';
    evidence: ('project' | 'internship' | 'certification' | 'coursework' | 'none')[];
  }[];
  interests?:
    | { skillId?: string | undefined; careerFamily?: string | undefined; weight: 1 | 2 | 3 }[]
    | undefined;
}

export type SourceRef =
  | {
      type: 'course';
      courseId: string;
      courseTitle: string;
      status: string;
      contribution: number;
      gradeBand?: 'A' | 'B' | 'C' | 'D' | undefined;
    }
  | { type: 'self'; evidence: string[]; level: number };
export interface CareerResult {
  careerSlug: string;
  title: string;
  matchPercent: number;
  projectedPercent: number;
  deltaPercent: number;
  confidence: 'high' | 'medium' | 'low';
  strengths: { skillId: string; level: number; because: SourceRef[] }[];
  partial: { skillId: string; level: number; required: number }[];
  gaps: {
    skillId: string;
    level: number;
    required: number;
    tier: 'core' | 'important' | 'bonus';
  }[];
  gateApplied: boolean;
  nextBestActions: {
    type: string;
    id: string;
    title: string;
    reason: string;
    deltaPercent: number;
  }[];
}
export interface Recommendation {
  id: string;
  programSlug: string;
  profileSnapshot?: StudentInput | undefined;
  engineVersion: string;
  dataVersion: string;
  results: CareerResult[];
}
export type SimulationAction =
  | { type: 'course'; courseId: string }
  | { type: 'project'; careerSlug: string; projectTitle: string }
  | { type: 'skill'; skillId: string; level: 'aware' | 'working' | 'strong' };

const careerResultSchema = z.object({
  careerSlug: z.string(),
  title: z.string(),
  matchPercent: z.number(),
  projectedPercent: z.number(),
  deltaPercent: z.number(),
  confidence: z.enum(['high', 'medium', 'low']),
  strengths: z.array(
    z.object({
      skillId: z.string(),
      level: z.number(),
      because: z.array(
        z.discriminatedUnion('type', [
          z.object({
            type: z.literal('course'),
            courseId: z.string(),
            courseTitle: z.string(),
            status: z.string(),
            contribution: z.number(),
            gradeBand: z.enum(['A', 'B', 'C', 'D']).optional(),
          }),
          z.object({ type: z.literal('self'), evidence: z.array(z.string()), level: z.number() }),
        ]),
      ),
    }),
  ),
  partial: z.array(z.object({ skillId: z.string(), level: z.number(), required: z.number() })),
  gaps: z.array(
    z.object({
      skillId: z.string(),
      level: z.number(),
      required: z.number(),
      tier: z.enum(['core', 'important', 'bonus']),
    }),
  ),
  gateApplied: z.boolean(),
  nextBestActions: z.array(
    z.object({
      type: z.string(),
      id: z.string(),
      title: z.string(),
      reason: z.string(),
      deltaPercent: z.number(),
    }),
  ),
});
const studentInputSchema = z.object({
  programSlug: z.string(),
  currentSemester: z.number(),
  courseStatus: z.record(z.string(), z.enum(['completed', 'in_progress', 'planned', 'skipped'])),
  selectedElectives: z.array(z.string()),
  gradeBand: z.record(z.string(), z.enum(['A', 'B', 'C', 'D'])).optional(),
  selfSkills: z.array(
    z.object({
      skillId: z.string(),
      level: z.enum(['aware', 'working', 'strong']),
      evidence: z.array(z.enum(['project', 'internship', 'certification', 'coursework', 'none'])),
    }),
  ),
  interests: z
    .array(
      z.object({
        skillId: z.string().optional(),
        careerFamily: z.string().optional(),
        weight: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      }),
    )
    .optional(),
});
const recommendationSchema = z.object({
  id: z.string(),
  programSlug: z.string().optional(),
  profileSnapshot: studentInputSchema.optional(),
  engineVersion: z.string(),
  dataVersion: z.string(),
  results: z.array(careerResultSchema),
});
const deltasSchema = z.object({
  deltas: z.array(
    z.object({
      careerSlug: z.string(),
      beforePercent: z.number(),
      afterPercent: z.number(),
      deltaPercent: z.number(),
    }),
  ),
});
export type SimulationDeltas = z.infer<typeof deltasSchema>;
export const createRecommendation = (input: StudentInput) =>
  requestJson('/recommendations', recommendationSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
export const simulateRecommendation = (student: StudentInput, actions: SimulationAction[]) =>
  requestJson('/recommendations/simulate', deltasSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student, actions }),
  });
export const getRecommendation = (id: string) =>
  requestJson(`/recommendations/${encodeURIComponent(id)}`, recommendationSchema, {
    cache: 'no-store',
  });
export const getExplanation = (id: string, careerSlug: string) =>
  requestJson(
    `/recommendations/${encodeURIComponent(id)}/explain`,
    ExplanationSchema.extend({ mode: z.enum(['ai', 'template']), cached: z.boolean() }),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ careerSlug }),
    },
  );
export const saveFeedback = (input: {
  recommendationId: string;
  careerSlug: string;
  rating: number;
  agrees: boolean;
  comment?: string;
}) =>
  requestJson('/feedback', z.object({ saved: z.boolean() }), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
export const suggestSkills = (text: string) =>
  requestJson(
    '/skills/suggest',
    z.object({ suggestions: z.array(z.object({ skillId: z.string(), reason: z.string() })) }),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    },
  );
export const register = (name: string, email: string, password: string) =>
  requestJson(
    '/auth/register',
    z.object({
      user: z.object({
        id: z.string(),
        email: z.string(),
        name: z.string(),
        role: z.enum(['student', 'admin']),
      }),
    }),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    },
  );
export const login = (email: string, password: string) =>
  requestJson(
    '/auth/login',
    z.object({
      user: z.object({
        id: z.string(),
        email: z.string(),
        name: z.string(),
        role: z.enum(['student', 'admin']),
      }),
    }),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    },
  );
export async function deleteAccount(password: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${base}/auth/me`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
  } catch {
    throw new ApiError(
      "We couldn't reach Tracepath. Your account was not deleted; try again in a moment.",
    );
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const parsedError = z
      .object({ error: z.object({ message: z.string(), code: z.string() }) })
      .safeParse(body);
    throw new ApiError(
      parsedError.success
        ? parsedError.data.error.message
        : 'The account could not be deleted. Try again.',
      response.status,
      parsedError.success ? parsedError.data.error.code : 'API_ERROR',
    );
  }
}
export const getCurrentUser = () =>
  requestJson(
    '/auth/me',
    z.object({
      user: z.object({
        id: z.string(),
        email: z.string(),
        name: z.string(),
        role: z.enum(['student', 'admin']),
      }),
    }),
  );
export async function logout(): Promise<void> {
  const response = await fetch(`${base}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok)
    throw new ApiError(
      "We couldn't end this session. Try again.",
      response.status,
      'LOGOUT_FAILED',
    );
}
export const getAdminReport = () =>
  requestJson(
    '/admin/data-report',
    z.object({
      dataVersion: z.string().nullable(),
      programs: z.object({
        total: z.number(),
        needsReview: z.number(),
        flaggedCourses: z.array(
          z.object({
            programSlug: z.string(),
            title: z.string(),
            semester: z.number().nullable(),
            creditHours: z.number().nullable(),
            needsReview: z.boolean(),
          }),
        ),
      }),
      skills: z.object({ total: z.number(), draft: z.number() }),
      courseSkills: z.object({ total: z.number(), draft: z.number() }),
      careers: z.object({ total: z.number(), draft: z.number() }),
    }),
  );
export const getAdminFeedback = () =>
  requestJson(
    '/admin/feedback',
    z.object({
      total: z.number(),
      averageRating: z.number().nullable(),
      agreementRate: z.number().nullable(),
      entries: z.array(z.record(z.string(), z.unknown())),
    }),
  );
export const getAdminAudit = () =>
  requestJson('/admin/audit', z.array(z.record(z.string(), z.unknown())));
export const getAdminMappings = () =>
  requestJson('/admin/course-skills', z.array(z.record(z.string(), z.unknown())));
export const importProgram = (program: unknown, dryRun = true) =>
  requestJson(
    '/admin/programs/import',
    z.object({
      dryRun: z.boolean(),
      exists: z.boolean().optional(),
      created: z.boolean(),
      changedFields: z.array(z.string()),
      dataVersion: z.string().optional(),
      before: z.unknown().optional(),
      after: z.unknown().optional(),
    }),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ program, dryRun }),
    },
  );
export const updateAdminCareer = (slug: string, career: unknown) =>
  requestJson(
    `/admin/careers/${encodeURIComponent(slug)}`,
    z.object({ career: CareerSchema, dataVersion: z.string() }),
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(career),
    },
  );
export const updateCourseSkills = (mappings: unknown[], reviewed: boolean) =>
  requestJson(
    '/admin/course-skills',
    z.object({
      updated: z.number(),
      reviewed: z.boolean(),
      dataVersion: z.string(),
      mappings: z.array(z.record(z.string(), z.unknown())),
    }),
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mappings, reviewed }),
    },
  );
