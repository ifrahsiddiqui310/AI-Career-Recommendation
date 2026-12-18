import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION, recommend, simulate } from '../src/index.js';
import type { Career, EngineDataset, StudentInput } from '../src/types.js';
import { dataset } from './dataset.js';

interface GoldenFixture {
  label: string;
  input: StudentInput;
  expectedCareerSlug: string;
  expectedMatchPercent: number;
}

const fixtures = JSON.parse(
  readFileSync(fileURLToPath(new URL('../fixtures/bses-golden.json', import.meta.url)), 'utf8'),
) as GoldenFixture[];

const smallDataset: EngineDataset = {
  program: {
    slug: 'test-program',
    dataConfidence: 'verified',
    courses: [
      { title: 'Course One', semester: 1, creditHours: 3, kind: 'core', placementVerified: true },
      { title: 'Course Two', semester: 2, creditHours: 3, kind: 'core', placementVerified: true },
    ],
    electivePools: [],
  },
  skills: [
    { id: 'skill_one', name: 'Skill One' },
    { id: 'skill_two', name: 'Skill Two' },
  ],
  courseSkills: [
    { courseId: 'course-one', skillId: 'skill_one', contribution: 0.4 },
    { courseId: 'course-two', skillId: 'skill_two', contribution: 0.5 },
  ],
  careers: [
    {
      slug: 'career-one',
      title: 'Career One',
      family: 'engineering',
      requirements: [
        { skillId: 'skill_one', tier: 'core', weight: 5, requiredLevel: 0.6 },
        { skillId: 'skill_two', tier: 'important', weight: 3, requiredLevel: 0.5 },
      ],
      projectIdeas: [],
      resources: [],
    },
    {
      slug: 'career-two',
      title: 'Career Two',
      family: 'engineering',
      requirements: [{ skillId: 'skill_two', tier: 'core', weight: 1, requiredLevel: 0.5 }],
      projectIdeas: [],
      resources: [],
    },
  ],
};

const baseStudent = (): StudentInput => ({
  programSlug: 'test-program',
  currentSemester: 1,
  courseStatus: {},
  selectedElectives: [],
  selfSkills: [],
});

describe('recommendation engine golden set', () => {
  it('uses the declared engine version', () => expect(ENGINE_VERSION).toBe('1.0.0'));
  it.each(fixtures.map((fixture) => [fixture.label, fixture] as const))(
    '%s matches the documented golden score within half a point',
    (_label, fixture) => {
      const result = recommend(fixture.input, dataset).results.find(
        (item) => item.careerSlug === fixture.expectedCareerSlug,
      );
      expect(result).toBeDefined();
      expect(
        Math.abs((result?.matchPercent ?? 0) - fixture.expectedMatchPercent),
      ).toBeLessThanOrEqual(0.5);
    },
  );

  it('caps a high raw score at 70 when a core skill is missing', () => {
    const gateCareer: Career = {
      slug: 'gated',
      title: 'Gated',
      family: 'test',
      projectIdeas: [],
      resources: [],
      requirements: [
        { skillId: 'covered', tier: 'core', weight: 9, requiredLevel: 0.6 },
        { skillId: 'missing', tier: 'core', weight: 1, requiredLevel: 0.6 },
      ],
    };
    const gateData: EngineDataset = {
      ...smallDataset,
      skills: [
        { id: 'covered', name: 'Covered' },
        { id: 'missing', name: 'Missing' },
      ],
      courseSkills: [{ courseId: 'course-one', skillId: 'covered', contribution: 0.8 }],
      careers: [gateCareer],
    };
    const result = recommend(
      { ...baseStudent(), courseStatus: { 'course-one': 'completed' } },
      gateData,
    ).results[0];
    expect(result?.gateApplied).toBe(true);
    expect(result?.matchPercent).toBe(70);
  });

  it('reports only changed percentages from a what-if course action', () => {
    const deltas = simulate(
      baseStudent(),
      [{ type: 'course', courseId: 'course-one' }],
      smallDataset,
    );
    expect(deltas.find((item) => item.careerSlug === 'career-one')?.deltaPercent).toBeGreaterThan(
      0,
    );
    expect(deltas).toHaveLength(2);
  });
});

describe('elective pool selections', () => {
  const pooled: EngineDataset = {
    ...smallDataset,
    program: {
      ...smallDataset.program,
      electivePools: [{ name: 'Technical electives', pickCount: 1, courses: ['Edge AI'] }],
    },
  };

  it('accepts a pool-only elective without changing scores', () => {
    const without = recommend(baseStudent(), pooled);
    const withPick = recommend({ ...baseStudent(), selectedElectives: ['edge-ai'] }, pooled);
    expect(withPick.results.map((result) => result.matchPercent)).toEqual(
      without.results.map((result) => result.matchPercent),
    );
  });

  it('still rejects electives that are in neither the roadmap nor a pool', () => {
    expect(() =>
      recommend({ ...baseStudent(), selectedElectives: ['not-offered'] }, pooled),
    ).toThrow('Unknown course ID: not-offered');
  });
});

describe('recommendation engine properties', () => {
  const courseStatusArbitrary = fc.record({
    'course-one': fc.constantFrom('planned' as const, 'completed' as const),
    'course-two': fc.constantFrom('planned' as const, 'completed' as const),
  });
  const runs = { numRuns: 1000 };

  it('keeps scores in range and projected scores do not fall without skips', () => {
    fc.assert(
      fc.property(courseStatusArbitrary, (courseStatus) => {
        const result = recommend({ ...baseStudent(), courseStatus }, smallDataset);
        return result.results.every(
          (item) =>
            item.matchPercent >= 0 &&
            item.matchPercent <= 100 &&
            item.projectedPercent >= item.matchPercent,
        );
      }),
      runs,
    );
  });

  it('completing an additional course cannot lower a career match', () => {
    fc.assert(
      fc.property(courseStatusArbitrary, (courseStatus) => {
        const before = recommend({ ...baseStudent(), courseStatus }, smallDataset);
        const after = recommend(
          { ...baseStudent(), courseStatus: { ...courseStatus, 'course-one': 'completed' } },
          smallDataset,
        );
        return before.results.every(
          (item) =>
            (after.results.find((other) => other.careerSlug === item.careerSlug)?.matchPercent ??
              0) >= item.matchPercent,
        );
      }),
      runs,
    );
  });

  it('adding an evidenced self-skill cannot lower career matches', () => {
    fc.assert(
      fc.property(
        courseStatusArbitrary,
        fc.constantFrom('aware' as const, 'working' as const, 'strong' as const),
        (courseStatus, level) => {
          const input = { ...baseStudent(), courseStatus };
          const before = recommend(input, smallDataset);
          const after = recommend(
            { ...input, selfSkills: [{ skillId: 'skill_one', level, evidence: ['project'] }] },
            smallDataset,
          );
          return before.results.every(
            (item) =>
              (after.results.find((other) => other.careerSlug === item.careerSlug)?.matchPercent ??
                0) >= item.matchPercent,
          );
        },
      ),
      runs,
    );
  });

  it('ranking is stable when skill IDs are reordered', () => {
    fc.assert(
      fc.property(courseStatusArbitrary, (courseStatus) => {
        const input = { ...baseStudent(), courseStatus };
        const first = recommend(input, smallDataset).results;
        const second = recommend(input, {
          ...smallDataset,
          skills: [...smallDataset.skills].reverse(),
        }).results;
        return (
          first.map((item) => item.careerSlug).join(',') ===
          second.map((item) => item.careerSlug).join(',')
        );
      }),
      runs,
    );
  });
});
