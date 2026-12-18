import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { config } from '../src/config.js';
import { createApp } from '../src/app.js';
import { containsOnlyEngineNumbers } from '../src/routes/intelligence.js';
import { buildTemplateExplanation } from '../src/routes/intelligence.js';
import { readdirSync, readFileSync } from 'node:fs';
import { ConfigSchema, ExplanationSchema, ProgramSeedSchema } from '@tracepath/shared';
import type { AuthUser, DataRepository, JsonRecord, ProfileRecord } from '../src/types.js';
import type { DegreeFitDataset, EngineDataset, StudentInput } from '@tracepath/engine';

describe('seed programs', () => {
  it('match the schema the web app uses to read /programs', () => {
    const directory = new URL('../../../data/seed/programs/', import.meta.url);
    const files = readdirSync(directory).filter((file) => file.endsWith('.json'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const program: unknown = JSON.parse(readFileSync(new URL(file, directory), 'utf8'));
      const result = ProgramSeedSchema.safeParse(program);
      expect(result.success, `${file}: ${result.error?.message ?? ''}`).toBe(true);
    }
  });
});

describe('configuration schema', () => {
  it('applies feature-flag defaults before parsing string values', () => {
    const parsed = ConfigSchema.parse({
      NODE_ENV: 'test',
      PORT: '4000',
      WEB_ORIGIN: 'http://localhost:5173',
      MONGODB_URI: 'mongodb://localhost:27017/tracepath-test',
      JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
    });

    expect(parsed.ENABLE_WHAT_IF).toBe(true);
    expect(parsed.ENABLE_LLM_EXPLANATIONS).toBe(false);
    expect(
      ConfigSchema.parse({
        NODE_ENV: 'test',
        PORT: '4000',
        WEB_ORIGIN: 'http://localhost:5173',
        MONGODB_URI: 'mongodb://localhost:27017/tracepath-test',
        JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
        ENABLE_WHAT_IF: 'false',
      }).ENABLE_WHAT_IF,
    ).toBe(false);
  });

  it('defaults to one trusted proxy hop and accepts the Vercel-to-Railway chain', () => {
    const base = {
      NODE_ENV: 'production',
      WEB_ORIGIN: 'https://tracepath.vercel.app',
      MONGODB_URI: 'mongodb://mongo.railway.internal:27017/tracepath',
      JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
    };
    expect(ConfigSchema.parse(base).TRUST_PROXY_HOPS).toBe(1);
    expect(ConfigSchema.parse({ ...base, TRUST_PROXY_HOPS: '2' }).TRUST_PROXY_HOPS).toBe(2);
    expect(ConfigSchema.safeParse({ ...base, TRUST_PROXY_HOPS: '-1' }).success).toBe(false);
  });
});

class MemoryRepository implements DataRepository {
  readonly programs: JsonRecord[] = [
    {
      slug: 'bs-embedded-systems',
      name: 'Bachelor of Science in Embedded Systems',
      courses: [
        { title: 'Course One', semester: 1, creditHours: 3, kind: 'core', placementVerified: true },
      ],
    },
  ];
  readonly skills: JsonRecord[] = [{ id: 'c_cpp', name: 'C/C++' }];
  readonly careers: JsonRecord[] = [
    { slug: 'embedded-firmware-engineer', title: 'Embedded Firmware Engineer' },
  ];
  readonly users = new Map<string, AuthUser>();
  readonly profiles = new Map<string, ProfileRecord>();
  readonly recommendations = new Map<string, JsonRecord>();
  readonly feedback = new Map<string, { recommendationId: string; comment?: string }>();
  readonly engineDataset: EngineDataset = {
    program: {
      slug: 'bs-embedded-systems',
      dataConfidence: 'verified',
      courses: [
        { title: 'Course One', semester: 1, creditHours: 3, kind: 'core', placementVerified: true },
      ],
      electivePools: [],
    },
    skills: [{ id: 'skill_one', name: 'Skill One' }],
    courseSkills: [{ courseId: 'course-one', skillId: 'skill_one', contribution: 0.5 }],
    careers: [
      {
        slug: 'career-one',
        title: 'Career One',
        family: 'engineering',
        requirements: [{ skillId: 'skill_one', tier: 'core', weight: 1, requiredLevel: 0.5 }],
        projectIdeas: [],
        resources: [],
      },
    ],
  };
  readonly degreeFitDataset: DegreeFitDataset = {
    programs: [
      {
        slug: 'bs-embedded-systems',
        name: 'Bachelor of Science in Embedded Systems',
        shortName: 'BSES',
        level: 'BS',
        durationSemesters: 8,
        totalCreditHours: null,
        dataConfidence: 'partial',
        courses: [
          {
            title: 'Course One',
            semester: 1,
            creditHours: 3,
            kind: 'core',
            placementVerified: true,
          },
        ],
      },
    ],
    skills: [{ id: 'skill_one', name: 'Skill One' }],
    courseSkills: [
      { courseId: 'course-one', skillId: 'skill_one', contribution: 0.5, reviewStatus: 'draft' },
    ],
    careers: [
      {
        family: 'engineering',
        requirements: [{ skillId: 'skill_one', tier: 'core', weight: 1, requiredLevel: 0.5 }],
      },
    ],
  };

  async getPrograms() {
    return this.programs;
  }
  async getProgram(slug: string) {
    return this.programs.find((item) => item.slug === slug) ?? null;
  }
  async getSkills() {
    return this.skills;
  }
  async getCareers() {
    return this.careers;
  }
  async getCareer(slug: string) {
    return this.careers.find((item) => item.slug === slug) ?? null;
  }
  async getDataVersion() {
    return 'test-data-version';
  }
  async getEngineDataset(programSlug: string) {
    return programSlug === this.engineDataset.program.slug ? this.engineDataset : null;
  }
  async getDegreeFitDataset() {
    return this.degreeFitDataset;
  }
  async createRecommendation(input: {
    userId?: string;
    profileSnapshot: StudentInput;
    engineVersion: string;
    dataVersion: string;
    results: unknown[];
    expiresAt: Date;
  }) {
    const id = randomBytes(12).toString('hex');
    this.recommendations.set(id, { ...input, id, createdAt: new Date() });
    return id;
  }
  async getRecommendation(id: string) {
    return this.recommendations.get(id) ?? null;
  }
  async deleteRecommendation(id: string) {
    return this.recommendations.delete(id);
  }
  async findUserByEmail(email: string) {
    return [...this.users.values()].find((user) => user.email === email.toLowerCase()) ?? null;
  }
  async findUserById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findUserByIdWithPasswordHash(id: string) {
    return this.users.get(id) ?? null;
  }
  async createUser(input: { email: string; passwordHash: string; name: string }) {
    if (await this.findUserByEmail(input.email)) {
      throw Object.assign(new Error('duplicate'), { code: 11000 });
    }
    const user: AuthUser = { id: randomBytes(8).toString('hex'), ...input, role: 'student' };
    this.users.set(user.id, user);
    return user;
  }
  async deleteAccount(id: string, anonymousToken?: string) {
    const recommendationIds = [...this.recommendations.entries()]
      .filter(([, recommendation]) => recommendation.userId === id)
      .map(([recommendationId]) => recommendationId);
    for (const recommendationId of recommendationIds) {
      this.recommendations.delete(recommendationId);
      for (const [feedbackId, item] of this.feedback) {
        if (item.recommendationId === recommendationId) this.feedback.delete(feedbackId);
      }
    }
    this.profiles.delete(id);
    if (anonymousToken) this.profiles.delete(anonymousToken);
    return this.users.delete(id);
  }
  async getProfile(owner: { userId?: string; anonymousToken?: string }) {
    return this.profiles.get(owner.userId ?? owner.anonymousToken ?? '') ?? null;
  }
  async saveProfile(
    owner: { userId?: string; anonymousToken?: string },
    profile: Omit<ProfileRecord, 'id' | 'updatedAt' | 'userId' | 'anonymousToken'>,
  ) {
    const record = {
      ...profile,
      ...owner,
      id: randomBytes(8).toString('hex'),
      updatedAt: new Date(),
    };
    this.profiles.set(owner.userId ?? owner.anonymousToken ?? '', record);
    return record;
  }
}

const createHarness = () => {
  const repository = new MemoryRepository();
  return { repository, app: createApp(repository) };
};

describe('Tracepath API Phase 2', () => {
  it('serves catalogue data with cache headers and request IDs', async () => {
    const { app } = createHarness();
    const response = await request(app).get('/api/v1/programs').expect(200);
    expect(response.body).toHaveLength(1);
    expect(response.headers['cache-control']).toBe('private, max-age=60');
    expect(response.headers['x-request-id']).toBeTruthy();
    await request(app).get('/api/v1/programs/bs-embedded-systems').expect(200);
    await request(app).get('/api/v1/careers/embedded-firmware-engineer').expect(200);
    await request(app).get('/api/v1/careers/not-a-career').expect(404);
    await request(app).get('/api/v1/skills').expect(200);
    await request(app).get('/api/v1/health').expect(200, {
      status: 'ok',
      dataVersion: 'test-data-version',
    });
  });

  it('accepts electives chosen from a pool that the semester roadmap does not repeat', async () => {
    const { app, repository } = createHarness();
    repository.engineDataset.program.electivePools = [
      { name: 'Technical electives', pickCount: 1, courses: ['Edge AI'] },
    ];
    const student = {
      programSlug: 'bs-embedded-systems',
      currentSemester: 1,
      courseStatus: {},
      selfSkills: [],
    };
    await request(app)
      .post('/api/v1/recommendations')
      .send({ ...student, selectedElectives: ['edge-ai'] })
      .expect(201);
    const unknown = await request(app)
      .post('/api/v1/recommendations')
      .send({ ...student, selectedElectives: ['not-offered'] })
      .expect(400);
    expect(unknown.body.error.code).toBe('UNKNOWN_COURSE');
    const unknownStatus = await request(app)
      .post('/api/v1/recommendations')
      .send({ ...student, selectedElectives: [], courseStatus: { 'edge-ai': 'completed' } })
      .expect(400);
    expect(unknownStatus.body.error.code).toBe('UNKNOWN_COURSE');
  });

  it('serves non-official course ideas without adding them to roadmaps or recommendation scores', async () => {
    const { app, repository } = createHarness();
    const student = {
      programSlug: 'bs-embedded-systems',
      currentSemester: 1,
      courseStatus: {},
      selectedElectives: [],
      selfSkills: [],
    };
    const baseline = await request(app).post('/api/v1/recommendations').send(student).expect(201);
    const ideas = await request(app)
      .get('/api/v1/programs/bs-embedded-systems/course-ideas')
      .expect(200);
    expect(ideas.body.status).toBe('suggested_not_official');
    expect(ideas.body.notice).toContain('not confirmed UOL course offerings');
    expect(ideas.body.ideas.length).toBeGreaterThan(0);
    expect(repository.engineDataset.program.courses.map((course) => course.title)).toEqual([
      'Course One',
    ]);
    const program = await request(app).get('/api/v1/programs/bs-embedded-systems').expect(200);
    expect(program.body.courses.map((course: { title: string }) => course.title)).toEqual([
      'Course One',
    ]);
    const after = await request(app).post('/api/v1/recommendations').send(student).expect(201);
    expect(after.body.results).toEqual(baseline.body.results);
    await request(app).get('/api/v1/programs/not-a-program/course-ideas').expect(404);
  });

  it('ranks degrees deterministically and warns about draft curriculum mappings', async () => {
    const { app } = createHarness();
    const response = await request(app)
      .post('/api/v1/degree-recommendations')
      .send({ selfSkills: [], interests: [{ skillId: 'skill_one', weight: 3 }] })
      .expect(200);
    expect(response.body.results[0].programSlug).toBe('bs-embedded-systems');
    expect(response.body.results[0].matchPercent).toBe(50);
    expect(response.body.results[0].confidence).toBe('low');
    expect(response.body.results[0].reviewedMappingCoveragePercent).toBe(0);
    expect(response.body.notice).toContain('Exploratory fit only');
    expect(response.headers['cache-control']).toContain('no-store');
  });

  it('rejects unknown skills in degree-fit input', async () => {
    const { app } = createHarness();
    const response = await request(app)
      .post('/api/v1/degree-recommendations')
      .send({ selfSkills: [{ skillId: 'unknown_skill', level: 'working', evidence: ['project'] }] })
      .expect(400);
    expect(response.body.error.code).toBe('UNKNOWN_SKILL');
  });

  it('rejects repeated interests that could distort degree-fit rankings', async () => {
    const { app } = createHarness();
    const response = await request(app)
      .post('/api/v1/degree-recommendations')
      .send({
        selfSkills: [],
        interests: [
          { skillId: 'skill_one', weight: 3 },
          { skillId: 'skill_one', weight: 3 },
        ],
      })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns standard errors for malformed parameters and Mongo operators', async () => {
    const { app } = createHarness();
    const invalid = await request(app).get('/api/v1/programs/%24where').expect(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
    const operator = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'a@example.com', password: { $ne: '' } })
      .expect(400);
    expect(operator.body.error.code).toBe('INVALID_INPUT');
    expect(operator.body.error).not.toHaveProperty('stack');
  });

  it('registers students, rejects duplicates, and blocks role escalation', async () => {
    const { app } = createHarness();
    const denied = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'admin@example.com',
        password: 'long-enough-password',
        name: 'Admin',
        role: 'admin',
      })
      .expect(400);
    expect(denied.body.error.code).toBe('VALIDATION_ERROR');
    const registered = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'student@example.com', password: 'long-enough-password', name: 'Student' })
      .expect(201);
    expect(registered.body.user.role).toBe('student');
    const sessionCookie = registered.headers['set-cookie'][0] as string;
    expect(sessionCookie).toContain('HttpOnly');
    await request(app).get('/api/v1/auth/me').set('Cookie', sessionCookie).expect(200);
    await request(app).post('/api/v1/auth/logout').set('Cookie', sessionCookie).expect(204);
    await request(app).get('/api/v1/auth/me').expect(401);
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'student@example.com', password: 'long-enough-password', name: 'Student' })
      .expect(409);
  });

  it('associates signed-in recommendations with their account and hides them from other sessions', async () => {
    const { app, repository } = createHarness();
    const student = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'owner@example.com', password: 'a-long-test-password', name: 'Owner' })
      .expect(201);
    const ownerCookie = student.headers['set-cookie'][0] as string;
    const other = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'other@example.com', password: 'a-long-test-password', name: 'Other' })
      .expect(201);
    const saved = await request(app)
      .post('/api/v1/recommendations')
      .set('Cookie', ownerCookie)
      .send({
        programSlug: 'bs-embedded-systems',
        currentSemester: 1,
        courseStatus: {},
        selectedElectives: [],
        selfSkills: [],
      })
      .expect(201);
    expect(repository.recommendations.get(saved.body.id)?.userId).toBe(student.body.user.id);
    await request(app).get(`/api/v1/recommendations/${saved.body.id}`).expect(404);
    await request(app)
      .get(`/api/v1/recommendations/${saved.body.id}`)
      .set('Cookie', other.headers['set-cookie'][0] as string)
      .expect(404);
    await request(app)
      .get(`/api/v1/recommendations/${saved.body.id}`)
      .set('Cookie', ownerCookie)
      .expect(200);
  });

  it('deletes an account and its owned profile, recommendations, and feedback after password confirmation', async () => {
    const { app, repository } = createHarness();
    const anonymousProfile = await request(app)
      .put('/api/v1/me/profile')
      .send({
        programId: 'bs-embedded-systems',
        currentSemester: 1,
        courseStatus: [],
        selectedElectives: [],
        selfSkills: [],
        interests: [],
      })
      .expect(200);
    const anonymousCookie = (anonymousProfile.headers['set-cookie'][0] as string).split(';')[0];
    const anonymousToken = anonymousCookie.split('=')[1];
    const registered = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'erase@example.com', password: 'a-long-test-password', name: 'Erase Me' })
      .expect(201);
    const cookie = (registered.headers['set-cookie'][0] as string).split(';')[0];
    await request(app)
      .put('/api/v1/me/profile')
      .set('Cookie', cookie)
      .send({
        programId: 'bs-embedded-systems',
        currentSemester: 1,
        courseStatus: [],
        selectedElectives: [],
        selfSkills: [],
        interests: [],
      })
      .expect(200);
    const recommendation = await request(app)
      .post('/api/v1/recommendations')
      .set('Cookie', cookie)
      .send({
        programSlug: 'bs-embedded-systems',
        currentSemester: 1,
        courseStatus: {},
        selectedElectives: [],
        selfSkills: [],
      })
      .expect(201);
    repository.feedback.set('feedback-1', {
      recommendationId: recommendation.body.id,
      comment: 'A personal note',
    });

    await request(app)
      .delete('/api/v1/auth/me')
      .set('Cookie', `${cookie}; ${anonymousCookie}`)
      .send({ password: 'incorrect-password' })
      .expect(401);
    expect(repository.users.has(registered.body.user.id)).toBe(true);

    const deleted = await request(app)
      .delete('/api/v1/auth/me')
      .set('Cookie', `${cookie}; ${anonymousCookie}`)
      .send({ password: 'a-long-test-password' })
      .expect(204);
    expect(deleted.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('tracepath_session=;'),
        expect.stringContaining('tracepath_profile=;'),
      ]),
    );
    expect(repository.users.has(registered.body.user.id)).toBe(false);
    expect(repository.profiles.has(registered.body.user.id)).toBe(false);
    expect(repository.profiles.has(anonymousToken)).toBe(false);
    expect(repository.recommendations.has(recommendation.body.id)).toBe(false);
    expect(repository.feedback.has('feedback-1')).toBe(false);
    await request(app).get('/api/v1/auth/me').set('Cookie', cookie).expect(401);
  });

  it('uses generic credential failures and rejects expired sessions', async () => {
    const { app, repository } = createHarness();
    const passwordHash = await bcrypt.hash('correct-horse-battery', 4);
    const user = await repository.createUser({
      email: 'student@example.com',
      name: 'Student',
      passwordHash,
    });
    const failed = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'student@example.com', password: 'incorrect-password' })
      .expect(401);
    expect(failed.body.error.message).toBe('Email or password is incorrect.');
    const signedIn = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'student@example.com', password: 'correct-horse-battery' })
      .expect(200);
    expect(signedIn.body.user.email).toBe('student@example.com');
    const expired = jwt.sign({ email: user.email, name: user.name }, config.JWT_SECRET, {
      subject: user.id,
      issuer: 'tracepath',
      expiresIn: -1,
    });
    await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `tracepath_session=${expired}`)
      .expect(401);
  });

  it('saves an anonymous profile under an opaque HttpOnly token', async () => {
    const { app } = createHarness();
    const saved = await request(app)
      .put('/api/v1/me/profile')
      .send({
        programId: 'bs-embedded-systems',
        currentSemester: 1,
        courseStatus: [],
        selectedElectives: [],
        selfSkills: [],
        interests: [],
      })
      .expect(200);
    const cookie = saved.headers['set-cookie'][0] as string;
    expect(cookie).toContain('HttpOnly');
    expect(saved.body.profile).not.toHaveProperty('anonymousToken');
    const loaded = await request(app).get('/api/v1/me/profile').set('Cookie', cookie).expect(200);
    expect(loaded.body.profile.programId).toBe('bs-embedded-systems');
  });

  it('publishes the generated OpenAPI document', async () => {
    const { app } = createHarness();
    const docs = await request(app).get('/api/docs/openapi.json').expect(200);
    expect(docs.body.openapi).toBe('3.1.0');
    expect(docs.body.paths['/auth/register']).toBeTruthy();
    expect(docs.body.paths['/auth/me'].delete).toBeTruthy();
    expect(docs.body.paths['/recommendations']).toBeTruthy();
    expect(docs.body.paths['/degree-recommendations']).toBeTruthy();
    await request(app).get('/api/docs').expect(200);
  });

  it('creates, reopens, and simulates deterministic recommendation results', async () => {
    const { app } = createHarness();
    const student = {
      programSlug: 'bs-embedded-systems',
      currentSemester: 1,
      courseStatus: {},
      selectedElectives: [],
      selfSkills: [],
    };
    await request(app)
      .post('/api/v1/recommendations')
      .send({
        ...student,
        selfSkills: [{ skillId: 'misspelled_skill', level: 'working', evidence: ['project'] }],
      })
      .expect(400);
    const saved = await request(app).post('/api/v1/recommendations').send(student).expect(201);
    expect(saved.body.results[0].careerSlug).toBe('career-one');
    expect(saved.body.results[0].matchPercent).toBe(0);
    const reopened = await request(app).get(`/api/v1/recommendations/${saved.body.id}`).expect(200);
    expect(reopened.body.dataVersion).toBe('test-data-version');
    expect(reopened.body.profileSnapshot.programSlug).toBe('bs-embedded-systems');
    await request(app).delete(`/api/v1/recommendations/${saved.body.id}`).expect(204);
    await request(app).get(`/api/v1/recommendations/${saved.body.id}`).expect(404);
    const simulated = await request(app)
      .post('/api/v1/recommendations/simulate')
      .send({ student, actions: [{ type: 'course', courseId: 'course-one' }] })
      .expect(200);
    expect(simulated.body.deltas[0].deltaPercent).toBeGreaterThan(0);
  });

  it('rate limits authentication attempts', async () => {
    const { app } = createHarness();
    for (let i = 0; i < 10; i += 1) {
      await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'a@example.com', password: 'wrong-password' });
    }
    const limited = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'a@example.com', password: 'wrong-password' })
      .expect(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
  });

  it('publishes feature flags and protects the admin routes by role', async () => {
    const { app } = createHarness();
    const flags = await request(app).get('/api/v1/features').expect(200);
    expect(typeof flags.body.whatIf).toBe('boolean');
    await request(app).get('/api/v1/admin/data-report').expect(401);
    const student = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'phase5@example.com', password: 'a-long-test-password', name: 'Student' })
      .expect(201);
    await request(app)
      .get('/api/v1/admin/data-report')
      .set('Cookie', student.headers['set-cookie'][0] as string)
      .expect(403);
  });

  it('rejects narrative numbers that are absent from engine output', () => {
    expect(containsOnlyEngineNumbers('The estimate is 72 percent.', { matchPercent: 72 })).toBe(
      true,
    );
    expect(containsOnlyEngineNumbers('The estimate is 91 percent.', { matchPercent: 72 })).toBe(
      false,
    );
    expect(
      containsOnlyEngineNumbers('The estimate is ninety one percent.', { matchPercent: 72 }),
    ).toBe(false);
    const result = {
      title: 'Embedded Firmware Engineer',
      matchPercent: 72,
      projectedPercent: 88,
      strengths: [{ skillId: 'c_cpp' }],
      gaps: [{ skillId: 'rtos' }],
    };
    const template = buildTemplateExplanation(result);
    expect(ExplanationSchema.safeParse(template).success).toBe(true);
    expect(
      containsOnlyEngineNumbers(`${template.summary} ${template.fourWeekPlan.join(' ')}`, result),
    ).toBe(true);
  });
});
