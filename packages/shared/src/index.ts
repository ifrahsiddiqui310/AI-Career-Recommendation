import { z } from 'zod';

export const Confidence = z.enum(['verified', 'partial', 'needs_review']);
export const ReviewStatus = z.enum(['draft', 'reviewed']);
export const CourseKind = z.enum(['general', 'math', 'core', 'lab', 'elective', 'project']);
export const CourseSeedSchema = z
  .object({
    title: z.string().min(1),
    semester: z.number().int().min(1).max(8).nullable(),
    creditHours: z.number().nonnegative().nullable(),
    kind: CourseKind,
    placementVerified: z.boolean(),
    needsReview: z.boolean().optional(),
    description: z.string().optional(),
  })
  .strict();
export const ProgramSeedSchema = z
  .object({
    slug: z.string(),
    university: z.string(),
    department: z.object({
      slug: z.string(),
      name: z.string(),
      faculty: z.string(),
      siteUrl: z.string().url(),
    }),
    name: z.string(),
    shortName: z.string(),
    level: z.enum(['BS', 'ADP', 'BET']),
    durationSemesters: z.number().int().positive(),
    totalCreditHours: z.number().nonnegative().nullable(),
    admissionNote: z.string().optional(),
    description: z.string().optional(),
    sourceUrl: z.string().url(),
    verifiedAt: z.string(),
    dataConfidence: Confidence,
    courses: z.array(CourseSeedSchema),
    electivePools: z.array(
      z.object({
        name: z.string(),
        pickCount: z.number().int().nonnegative().nullable(),
        courses: z.array(z.string()),
      }),
    ),
    needsReview: z.boolean().optional(),
  })
  .strict();
export const CourseIdeaSchema = z
  .object({ title: z.string().min(1), rationale: z.string().min(1) })
  .strict();
export const CourseIdeasByProgramSchema = z.record(
  z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  z.array(CourseIdeaSchema),
);
export const CourseIdeasResponseSchema = z
  .object({
    programSlug: z.string(),
    status: z.literal('suggested_not_official'),
    notice: z.string().min(1),
    ideas: z.array(CourseIdeaSchema),
  })
  .strict();
export const SkillSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_]*$/),
    name: z.string(),
    category: z.string(),
    description: z.string(),
    rubric: z.object({
      aware: z.number().min(0).max(1),
      working: z.number().min(0).max(1),
      strong: z.number().min(0).max(1),
    }),
    sourceUrl: z.string().min(1),
    verifiedAt: z.string(),
    dataConfidence: Confidence,
    reviewStatus: ReviewStatus,
  })
  .strict();
export const CourseSkillSchema = z
  .object({
    courseTitle: z.string(),
    mappings: z.array(
      z.object({
        skillId: z.string(),
        contribution: z.number().min(0).max(1),
        rationale: z.string(),
        reviewStatus: ReviewStatus,
      }),
    ),
    sourceUrl: z.string(),
    verifiedAt: z.string(),
    dataConfidence: Confidence,
  })
  .strict();
export const CareerSchema = z
  .object({
    slug: z.string(),
    title: z.string(),
    family: z.string(),
    summary: z.string(),
    requirements: z.array(
      z.object({
        skillId: z.string(),
        tier: z.enum(['core', 'important', 'bonus']),
        weight: z.number().positive(),
        requiredLevel: z.number().min(0).max(1),
      }),
    ),
    conditionalBonus: z.enum(['highest_domain_skill']).optional(),
    pathSteps: z.array(z.string()).length(4),
    projectIdeas: z
      .array(
        z.object({
          title: z.string(),
          skills: z.array(z.object({ skillId: z.string(), uplift: z.number().min(0).max(1) })),
        }),
      )
      .length(3),
    resources: z.array(
      z.object({
        title: z.string(),
        url: z.string().url(),
        skills: z.array(z.string()),
        skillUplift: z.number().min(0).max(1).optional(),
      }),
    ),
    evidenceNotes: z.array(
      z.object({ source: z.string(), date: z.string(), observedSkills: z.array(z.string()) }),
    ),
    evidenceNotesTodo: z.boolean().optional(),
    reviewStatus: ReviewStatus,
    sourceUrl: z.string(),
    verifiedAt: z.string(),
    dataConfidence: Confidence,
  })
  .strict();
export const UniversitySchema = z.object({
  slug: z.string(),
  name: z.string(),
  siteUrl: z.string().url(),
  sourceUrl: z.string().url(),
  verifiedAt: z.string(),
  dataConfidence: Confidence,
});
export const DepartmentSchema = z.object({
  universityId: z.string().optional(),
  university: z.string().optional(),
  slug: z.string(),
  name: z.string(),
  faculty: z.string(),
  siteUrl: z.string().url(),
  sourceUrl: z.string().url(),
  verifiedAt: z.string(),
  dataConfidence: Confidence,
});
export const CourseSchema = z.object({
  slug: z.string(),
  title: z.string(),
  kind: CourseKind,
  defaultCreditHours: z.number().nonnegative().optional(),
  sourceUrl: z.string().url(),
  verifiedAt: z.string(),
  dataConfidence: Confidence,
});
export const ProgramCourseSchema = z.object({
  programId: z.string(),
  courseId: z.string(),
  semester: z.number().int().min(1).nullable(),
  creditHours: z.number().nonnegative().nullable(),
  kind: CourseKind,
  electivePool: z.string().optional(),
  placementVerified: z.boolean(),
  needsReview: z.boolean().optional(),
  sourceUrl: z.string().url(),
  verifiedAt: z.string(),
  dataConfidence: Confidence,
});
export const CourseSkillRecordSchema = z.object({
  courseId: z.string(),
  skillId: z.string(),
  contribution: z.number().min(0).max(1),
  rationale: z.string(),
  reviewStatus: ReviewStatus,
  reviewedBy: z.string().optional(),
  reviewedAt: z.string().optional(),
  sourceUrl: z.string().url(),
  verifiedAt: z.string(),
  dataConfidence: Confidence,
});
export const CareerRecordSchema = z.object({
  slug: z.string(),
  title: z.string(),
  family: z.string(),
  summary: z.string(),
  requirements: z.array(
    z.object({
      skillId: z.string(),
      tier: z.enum(['core', 'important', 'bonus']),
      weight: z.number(),
      requiredLevel: z.number(),
    }),
  ),
  conditionalBonus: z.enum(['highest_domain_skill']).optional(),
  pathSteps: z.array(z.string()),
  projectIdeas: z.array(z.unknown()),
  resources: z.array(z.unknown()),
  evidenceNotes: z.array(z.unknown()),
  evidenceNotesTodo: z.boolean().optional(),
  reviewStatus: ReviewStatus,
  sourceUrl: z.string(),
  verifiedAt: z.string(),
  dataConfidence: Confidence,
});
export const UserSchema = z.object({
  email: z.string().email(),
  passwordHash: z.string(),
  name: z.string(),
  role: z.enum(['student', 'admin']),
  createdAt: z.date(),
});
export const ProfileSchema = z.object({
  userId: z.string().optional(),
  anonymousToken: z.string().optional(),
  programId: z.string(),
  currentSemester: z.number().int().min(1).max(8),
  courseStatus: z.array(z.unknown()),
  selectedElectives: z.array(z.string()),
  selfSkills: z.array(z.unknown()),
  interests: z.array(z.string()),
  updatedAt: z.date(),
});
export const RecommendationSchema = z.object({
  userId: z.string().optional(),
  profileSnapshot: z.unknown(),
  engineVersion: z.string(),
  dataVersion: z.string(),
  results: z.array(z.unknown()),
  createdAt: z.date(),
  expiresAt: z.date(),
});
export const FeedbackSchema = z.object({
  recommendationId: z.string(),
  careerSlug: z.string(),
  rating: z.number().int().min(1).max(5),
  agrees: z.boolean(),
  comment: z.string().optional(),
  createdAt: z.date(),
});
export const SeedFilesSchema = z.object({
  universities: z.array(UniversitySchema),
  skills: z.array(SkillSchema),
  courseSkills: z.array(CourseSkillSchema),
  careers: z.array(CareerSchema),
});

export const RegisterInputSchema = z
  .object({
    email: z.string().email().max(254),
    password: z.string().min(10).max(128),
    name: z.string().trim().min(1).max(80),
  })
  .strict();
export const LoginInputSchema = z
  .object({ email: z.string().email().max(254), password: z.string().min(1).max(128) })
  .strict();
export const DeleteAccountInputSchema = z.object({ password: z.string().min(1).max(128) }).strict();
export const CourseStatusSchema = z
  .object({
    courseTitle: z.string().min(1).max(200),
    status: z.enum(['not_started', 'in_progress', 'completed', 'skipped']),
  })
  .strict();
export const SelfSkillSchema = z
  .object({
    skillId: z.string().regex(/^[a-z][a-z0-9_]*$/),
    level: z.number().min(0).max(1),
    evidence: z.string().max(500).optional(),
  })
  .strict();
export const ProfileInputSchema = z
  .object({
    programId: z.string().min(1),
    currentSemester: z.number().int().min(1).max(8),
    courseStatus: z.array(CourseStatusSchema).max(300),
    selectedElectives: z.array(z.string().min(1).max(200)).max(100),
    selfSkills: z.array(SelfSkillSchema).max(100),
    interests: z.array(z.string().trim().min(1).max(100)).max(50),
  })
  .strict();
export const FeedbackInputSchema = z
  .object({
    recommendationId: z.string().min(1),
    careerSlug: z.string().min(1),
    rating: z.number().int().min(1).max(5),
    agrees: z.boolean(),
    comment: z.string().max(1000).optional(),
  })
  .strict();
export const EvidenceSchema = z.enum([
  'project',
  'internship',
  'certification',
  'coursework',
  'none',
]);
export const StudentInputSchema = z
  .object({
    programSlug: z.string().min(1).max(100),
    currentSemester: z.number().int().positive().max(8),
    courseStatus: z.record(z.string(), z.enum(['completed', 'in_progress', 'planned', 'skipped'])),
    selectedElectives: z.array(z.string().max(200)).max(100),
    gradeBand: z.record(z.string(), z.enum(['A', 'B', 'C', 'D'])).optional(),
    selfSkills: z
      .array(
        z
          .object({
            skillId: z.string().regex(/^[a-z][a-z0-9_]*$/),
            level: z.enum(['aware', 'working', 'strong']),
            evidence: z.array(EvidenceSchema).max(10),
          })
          .strict(),
      )
      .max(100),
    interests: z
      .array(
        z
          .object({
            skillId: z.string().optional(),
            careerFamily: z.string().max(100).optional(),
            weight: z.union([z.literal(1), z.literal(2), z.literal(3)]),
          })
          .strict(),
      )
      .max(100)
      .optional(),
  })
  .strict();
export const DegreeFitInterestSchema = z
  .object({
    skillId: z
      .string()
      .regex(/^[a-z][a-z0-9_]*$/)
      .optional(),
    careerFamily: z.string().trim().min(1).max(100).optional(),
    weight: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  })
  .strict()
  .refine(
    (value) => Boolean(value.skillId) !== Boolean(value.careerFamily),
    'Choose either a skill or a career family.',
  );
export const DegreeFitInputSchema = z
  .object({
    selfSkills: z
      .array(
        z
          .object({
            skillId: z.string().regex(/^[a-z][a-z0-9_]*$/),
            level: z.enum(['aware', 'working', 'strong']),
            evidence: z.array(EvidenceSchema).max(10),
          })
          .strict(),
      )
      .max(100),
    interests: z.array(DegreeFitInterestSchema).max(100).optional(),
  })
  .strict()
  .refine(
    (value) =>
      new Set(value.selfSkills.map((skill) => skill.skillId)).size === value.selfSkills.length,
    'Each skill can only be entered once.',
  )
  .refine((value) => {
    const keys = (value.interests ?? []).map((interest) =>
      interest.skillId ? `skill:${interest.skillId}` : `family:${interest.careerFamily}`,
    );
    return new Set(keys).size === keys.length;
  }, 'Each interest can only be entered once.')
  .refine(
    (value) => value.selfSkills.length > 0 || (value.interests?.length ?? 0) > 0,
    'Add at least one skill or interest.',
  );
export const DegreeFitResultSchema = z
  .object({
    programSlug: z.string(),
    name: z.string(),
    shortName: z.string(),
    level: z.enum(['BS', 'ADP', 'BET']),
    durationSemesters: z.number().int().positive(),
    totalCreditHours: z.number().nonnegative().nullable(),
    dataConfidence: Confidence,
    confidence: z.enum(['high', 'medium', 'low']),
    matchPercent: z.number().int().min(0).max(100),
    interestAlignmentPercent: z.number().int().min(0).max(100),
    skillAlignmentPercent: z.number().int().min(0).max(100),
    mappingCoveragePercent: z.number().int().min(0).max(100),
    reviewedMappingCoveragePercent: z.number().int().min(0).max(100),
    alignedSkills: z.array(
      z
        .object({
          skillId: z.string(),
          name: z.string(),
          curriculumCoveragePercent: z.number().int().min(0).max(100),
        })
        .strict(),
    ),
  })
  .strict();
export const DegreeFitResponseSchema = z
  .object({
    engineVersion: z.string(),
    dataVersion: z.string(),
    notice: z.string().min(1),
    results: z.array(DegreeFitResultSchema),
  })
  .strict();
export const SimulationInputSchema = z
  .object({
    student: StudentInputSchema,
    actions: z
      .array(
        z.discriminatedUnion('type', [
          z.object({ type: z.literal('course'), courseId: z.string() }).strict(),
          z
            .object({
              type: z.literal('project'),
              careerSlug: z.string(),
              projectTitle: z.string(),
            })
            .strict(),
          z
            .object({
              type: z.literal('skill'),
              skillId: z.string(),
              level: z.enum(['aware', 'working', 'strong']),
            })
            .strict(),
        ]),
      )
      .max(20),
  })
  .strict();
const featureFlag = (defaultValue?: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .prefault(defaultValue ?? 'false');
export const ExplanationSchema = z
  .object({
    summary: z
      .string()
      .min(120)
      .max(5000)
      .refine(
        (value) =>
          value.trim().split(/\s+/).length >= 120 && value.trim().split(/\s+/).length <= 180,
        'Summary must contain 120–180 words.',
      ),
    fourWeekPlan: z.array(z.string().min(10).max(240)).length(4),
  })
  .strict();
export const AdminProgramImportSchema = z
  .object({ program: ProgramSeedSchema, dryRun: z.boolean().default(true) })
  .strict();
export const AdminCourseSkillUpdateSchema = z
  .object({
    mappings: z.array(CourseSkillRecordSchema).min(1).max(1000),
    reviewed: z.boolean().default(false),
  })
  .strict();
export const FeatureFlagsSchema = z
  .object({
    whatIf: z.boolean(),
    electiveAdvisor: z.boolean(),
    llmExplanations: z.boolean(),
    semanticSkills: z.boolean(),
    pdfExport: z.boolean(),
    feedback: z.boolean(),
    adminConsole: z.boolean(),
  })
  .strict();
export const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_ORIGIN: z
    .string()
    .refine(
      (value) =>
        value.split(',').every((origin) => z.string().url().safeParse(origin.trim()).success),
      'WEB_ORIGIN must contain comma-separated URLs',
    ),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(24),
  COOKIE_DOMAIN: z.string().optional(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().positive().default(300),
  // Number of reverse proxies in front of the API (Vercel rewrite + Railway edge = 2).
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  NVIDIA_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().default('nvidia/llama-3.1-nemotron-70b-instruct'),
  ENABLE_WHAT_IF: featureFlag('true'),
  ENABLE_ELECTIVE_ADVISOR: featureFlag('true'),
  ENABLE_LLM_EXPLANATIONS: featureFlag(),
  ENABLE_SEMANTIC_SKILLS: featureFlag(),
  ENABLE_PDF_EXPORT: featureFlag('true'),
  ENABLE_FEEDBACK: featureFlag('true'),
  ENABLE_ADMIN_CONSOLE: featureFlag('true'),
});
