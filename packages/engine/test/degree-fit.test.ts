import { describe, expect, it } from 'vitest';
import { recommendDegrees } from '../src/index.js';
import type { DegreeFitDataset, DegreeFitInput } from '../src/types.js';

const dataset: DegreeFitDataset = {
  programs: [
    {
      slug: 'program-ai',
      name: 'Applied AI',
      shortName: 'AAI',
      level: 'BS',
      durationSemesters: 8,
      totalCreditHours: 120,
      dataConfidence: 'partial',
      courses: [
        {
          title: 'Machine Learning',
          semester: 1,
          creditHours: 3,
          kind: 'core',
          placementVerified: true,
        },
        { title: 'Python', semester: 2, creditHours: 3, kind: 'core', placementVerified: true },
        {
          title: 'Unmapped Course',
          semester: 3,
          creditHours: 3,
          kind: 'core',
          placementVerified: true,
        },
      ],
    },
    {
      slug: 'program-writing',
      name: 'Technical Writing',
      shortName: 'TW',
      level: 'BS',
      durationSemesters: 8,
      totalCreditHours: 120,
      dataConfidence: 'verified',
      courses: [
        {
          title: 'Technical Writing',
          semester: 1,
          creditHours: 3,
          kind: 'core',
          placementVerified: true,
        },
      ],
    },
  ],
  skills: [
    { id: 'machine_learning', name: 'Machine learning' },
    { id: 'python', name: 'Python' },
    { id: 'technical_communication', name: 'Technical communication' },
  ],
  courseSkills: [
    {
      courseId: 'machine-learning',
      skillId: 'machine_learning',
      contribution: 0.7,
      reviewStatus: 'draft',
    },
    { courseId: 'python', skillId: 'python', contribution: 0.3, reviewStatus: 'draft' },
    {
      courseId: 'technical-writing',
      skillId: 'technical_communication',
      contribution: 0.9,
      reviewStatus: 'reviewed',
    },
  ],
  careers: [
    {
      family: 'AI',
      requirements: [
        { skillId: 'machine_learning', tier: 'core', weight: 2, requiredLevel: 0.7 },
        { skillId: 'python', tier: 'important', weight: 1, requiredLevel: 0.6 },
      ],
    },
  ],
};

const input: DegreeFitInput = {
  selfSkills: [{ skillId: 'technical_communication', level: 'strong', evidence: ['project'] }],
  interests: [{ skillId: 'machine_learning', weight: 3 }],
};

describe('degree fit recommendations', () => {
  it('prioritizes stated interests, returns mapping coverage, and flags draft evidence', () => {
    const result = recommendDegrees(input, dataset);
    expect(result.results[0]?.programSlug).toBe('program-ai');
    expect(result.results[0]?.matchPercent).toBe(49);
    expect(result.results[0]?.mappingCoveragePercent).toBe(67);
    expect(result.results[0]?.reviewedMappingCoveragePercent).toBe(0);
    expect(result.results[0]?.confidence).toBe('low');
    expect(result.results[1]?.confidence).toBe('high');
  });

  it('maps career-family interests to their weighted skills', () => {
    const result = recommendDegrees(
      { selfSkills: [], interests: [{ careerFamily: 'AI', weight: 3 }] },
      dataset,
    );
    expect(result.results[0]?.programSlug).toBe('program-ai');
    expect(result.results[0]?.interestAlignmentPercent).toBe(57);
  });

  it('rejects skills that do not exist in the fit dataset', () => {
    expect(() =>
      recommendDegrees(
        { selfSkills: [{ skillId: 'unknown_skill', level: 'working', evidence: ['project'] }] },
        dataset,
      ),
    ).toThrow('Unknown skill ID: unknown_skill');
  });
});
