import type {
  Action,
  Career,
  CareerResult,
  Confidence,
  DegreeFitDataset,
  DegreeFitInput,
  DegreeFitRecommendation,
  EngineDataset,
  EngineRecommendation,
  ProgramCourse,
  SimulationDelta,
  SourceRef,
  StudentInput,
} from './types.js';
export type * from './types.js';

export const ENGINE_VERSION = '1.0.0';
export const DEGREE_FIT_VERSION = '1.0.0';
const LEVEL = { aware: 0.3, working: 0.6, strong: 0.9 } as const;
const EVIDENCE = {
  none: 0.6,
  coursework: 0.8,
  certification: 0.9,
  project: 1,
  internship: 1.05,
} as const;
const STATUS = { completed: 1, in_progress: 0.5, planned: 0, skipped: 0 } as const;
const GRADE = { A: 1.05, B: 1, C: 0.9, D: 0.8 } as const;
const clamp = (value: number, max = 1): number => Math.max(0, Math.min(max, value));
const roundPercent = (value: number): number => Math.round(clamp(value) * 100);
const courseId = (title: string): string =>
  title
    .toLowerCase()
    .replace(/\s*\(elective\)$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

interface SkillProfile {
  courseLevel: number;
  selfLevel: number;
  level: number;
  sources: SourceRef[];
  evidencedSelfLevel: number;
}

interface Score {
  raw: number;
  final: number;
  gateApplied: boolean;
  coverages: Map<string, number>;
  skillProfiles: Map<string, SkillProfile>;
  requirements: Career['requirements'];
}

function isElective(course: ProgramCourse, program: EngineDataset['program']): boolean {
  const id = courseId(course.title);
  return (
    course.kind === 'elective' ||
    program.electivePools.some((pool) => pool.courses.some((title) => courseId(title) === id))
  );
}

function scoreSkills(
  student: StudentInput,
  dataset: EngineDataset,
  extraUplifts: Record<string, number> = {},
): Map<string, SkillProfile> {
  const profile = new Map<string, SkillProfile>();
  const selected = new Set(student.selectedElectives);
  const courseById = new Map(
    dataset.program.courses.map((course) => [courseId(course.title), course]),
  );
  const mappingByCourse = new Map<string, typeof dataset.courseSkills>();
  for (const mapping of dataset.courseSkills) {
    const list = mappingByCourse.get(mapping.courseId) ?? [];
    list.push(mapping);
    mappingByCourse.set(mapping.courseId, list);
  }
  const skillIds = new Set(dataset.skills.map((skill) => skill.id));
  for (const mapping of dataset.courseSkills) skillIds.add(mapping.skillId);
  for (const career of dataset.careers)
    for (const requirement of career.requirements) skillIds.add(requirement.skillId);
  for (const skillId of skillIds) {
    let courseTotal = 0;
    const sources: SourceRef[] = [];
    for (const [id, mappings] of mappingByCourse) {
      const course = courseById.get(id);
      if (!course || !mappings.some((mapping) => mapping.skillId === skillId)) continue;
      if (isElective(course, dataset.program) && !selected.has(id)) continue;
      const status = student.courseStatus[id] ?? 'planned';
      if (status === 'skipped') continue;
      const gradeBand = student.gradeBand?.[id];
      const gradeFactor = gradeBand ? GRADE[gradeBand] : 1;
      for (const mapping of mappings) {
        if (mapping.skillId !== skillId) continue;
        const contribution = mapping.contribution * STATUS[status] * gradeFactor;
        courseTotal += contribution;
        if (contribution > 0) {
          sources.push({
            type: 'course',
            courseId: id,
            courseTitle: course.title,
            status,
            contribution,
            ...(gradeBand ? { gradeBand } : {}),
          });
        }
      }
    }
    const courseLevel = Math.min(0.8, courseTotal);
    let selfMiss = 1;
    let selfTotal = 0;
    let evidencedSelfMiss = 1;
    for (const entry of student.selfSkills.filter((item) => item.skillId === skillId)) {
      const evidence = entry.evidence.length ? entry.evidence : ['none' as const];
      const factor = Math.max(...evidence.map((item) => EVIDENCE[item]));
      const level = Math.min(0.95, LEVEL[entry.level] * factor);
      selfMiss *= 1 - level;
      if (evidence.some((item) => item !== 'none')) evidencedSelfMiss *= 1 - level;
      sources.push({ type: 'self', evidence, level });
    }
    selfTotal = Math.min(0.95, 1 - selfMiss);
    const evidencedSelfLevel = Math.min(0.95, 1 - evidencedSelfMiss);
    const level = Math.min(
      0.95,
      1 - (1 - courseLevel) * (1 - selfTotal) + (extraUplifts[skillId] ?? 0),
    );
    profile.set(skillId, { courseLevel, selfLevel: selfTotal, level, sources, evidencedSelfLevel });
  }
  return profile;
}

function careerScore(
  student: StudentInput,
  career: Career,
  dataset: EngineDataset,
  extraUplifts: Record<string, number> = {},
): Score {
  const skillProfiles = scoreSkills(student, dataset, extraUplifts);
  const requirements = [...career.requirements];
  if (career.conditionalBonus === 'highest_domain_skill') {
    const existing = new Set(requirements.map((item) => item.skillId));
    const candidate = [...skillProfiles.entries()]
      .filter(([skillId, profile]) => !existing.has(skillId) && profile.level >= 0.4)
      .sort((a, b) => b[1].level - a[1].level || a[0].localeCompare(b[0]))[0];
    if (candidate)
      requirements.push({ skillId: candidate[0], tier: 'bonus', weight: 1, requiredLevel: 0.4 });
  }
  const coverages = new Map<string, number>();
  let weighted = 0;
  let totalWeight = 0;
  let coreGate = false;
  for (const requirement of requirements) {
    const level = skillProfiles.get(requirement.skillId)?.level ?? 0;
    const coverage = requirement.requiredLevel > 0 ? clamp(level / requirement.requiredLevel) : 0;
    coverages.set(requirement.skillId, coverage);
    weighted += requirement.weight * coverage;
    totalWeight += requirement.weight;
    if (requirement.tier === 'core' && coverage < 0.25) coreGate = true;
  }
  const raw = totalWeight > 0 ? weighted / totalWeight : 0;
  const gateApplied = coreGate;
  const gated = gateApplied ? Math.min(0.7, raw) : raw;
  const interests = student.interests ?? [];
  const interestWeight = interests.reduce((sum, item) => sum + item.weight, 0);
  const skillIds = new Set(requirements.map((requirement) => requirement.skillId));
  const alignedWeight = interests.reduce((sum, item) => {
    const aligned =
      Boolean(item.skillId && skillIds.has(item.skillId)) ||
      Boolean(item.careerFamily && item.careerFamily === career.family);
    return sum + (aligned ? item.weight : 0);
  }, 0);
  const interestScore = interestWeight > 0 ? alignedWeight / interestWeight : 0;
  const final = interestWeight > 0 ? 0.85 * gated + 0.15 * interestScore : gated;
  return { raw, final, gateApplied, coverages, skillProfiles, requirements };
}

function confidenceFor(score: Score, career: Career, dataset: EngineDataset): Confidence {
  let numerator = 0;
  let denominator = 0;
  for (const requirement of score.requirements) {
    const profile = score.skillProfiles.get(requirement.skillId);
    const weight = requirement.weight;
    denominator += weight * (score.coverages.get(requirement.skillId) ?? 0);
    const evidenceLevel = profile
      ? Math.min(0.95, 1 - (1 - profile.courseLevel) * (1 - profile.evidencedSelfLevel))
      : 0;
    numerator += weight * clamp(evidenceLevel / requirement.requiredLevel);
  }
  const evidenceShare = denominator > 0 ? Math.min(1, numerator / denominator) : 0;
  let confidence: Confidence =
    evidenceShare >= 0.75 && dataset.program.dataConfidence !== 'needs_review'
      ? 'high'
      : evidenceShare >= 0.5
        ? 'medium'
        : 'low';
  const hasUnplaced = dataset.program.courses.some((course) => course.semester === null);
  if (dataset.program.dataConfidence === 'partial' && hasUnplaced) {
    confidence = confidence === 'high' ? 'medium' : confidence === 'medium' ? 'low' : 'low';
  }
  return confidence;
}

function projectedStudent(
  student: StudentInput,
  career: Career,
  dataset: EngineDataset,
): StudentInput {
  const status: StudentInput['courseStatus'] = { ...student.courseStatus };
  const selected = new Set(student.selectedElectives);
  const poolCourses = new Set(
    dataset.program.electivePools.flatMap((pool) => pool.courses.map(courseId)),
  );
  for (const course of dataset.program.courses) {
    const id = courseId(course.title);
    const current = student.courseStatus[id] ?? 'planned';
    if (current === 'skipped') {
      status[id] = 'skipped';
    } else if (poolCourses.has(id) || isElective(course, dataset.program)) {
      if (selected.has(id)) status[id] = 'completed';
    } else {
      status[id] = 'completed';
    }
  }
  if (student.selectedElectives.length === 0) {
    for (const pool of dataset.program.electivePools) {
      const available = pool.courses.map(courseId).filter((id) => {
        const course = dataset.program.courses.find((item) => courseId(item.title) === id);
        return course && student.courseStatus[id] !== 'skipped';
      });
      const count = pool.pickCount ?? 1;
      for (let pick = 0; pick < count; pick += 1) {
        const base = careerScore(
          { ...student, courseStatus: status, selectedElectives: [...selected] },
          career,
          dataset,
        ).final;
        const choice = available
          .filter((id) => !selected.has(id))
          .map((id) => {
            const simulated = { ...status, [id]: 'completed' as const };
            const selectedElectives = [...selected, id];
            return {
              id,
              gain:
                careerScore(
                  { ...student, courseStatus: simulated, selectedElectives },
                  career,
                  dataset,
                ).final - base,
            };
          })
          .sort((a, b) => b.gain - a.gain || a.id.localeCompare(b.id))[0];
        if (!choice || choice.gain <= 0) break;
        status[choice.id] = 'completed';
        selected.add(choice.id);
      }
    }
  }
  return { ...student, courseStatus: status, selectedElectives: [...selected] };
}

function nextActions(
  student: StudentInput,
  career: Career,
  dataset: EngineDataset,
  current: Score,
): Action[] {
  const actions: Action[] = [];
  const currentPercent = roundPercent(current.final);
  const evaluate = (
    action: Omit<Action, 'deltaPercent'>,
    updated: StudentInput,
    uplifts?: Record<string, number>,
  ) => {
    const gain =
      roundPercent(careerScore(updated, career, dataset, uplifts).final) - currentPercent;
    if (gain > 0) actions.push({ ...action, deltaPercent: gain });
  };
  const poolTitles = new Set(
    dataset.program.electivePools.flatMap((pool) => pool.courses.map(courseId)),
  );
  for (const course of dataset.program.courses) {
    const id = courseId(course.title);
    const status = student.courseStatus[id] ?? 'planned';
    if (status === 'completed' || status === 'skipped') continue;
    const elective = isElective(course, dataset.program) || poolTitles.has(id);
    if (elective && student.selectedElectives.includes(id)) continue;
    const selectedElectives = elective
      ? [...new Set([...student.selectedElectives, id])]
      : student.selectedElectives;
    const title = elective ? `Elective: ${course.title}` : course.title;
    evaluate(
      {
        type: elective ? 'elective' : 'course',
        id,
        title,
        reason: elective
          ? `${course.title} strengthens skills required for ${career.title}.`
          : `Completing ${course.title} adds mapped skills for ${career.title}.`,
      },
      {
        ...student,
        courseStatus: { ...student.courseStatus, [id]: 'completed' },
        selectedElectives,
      },
    );
  }
  for (const project of career.projectIdeas) {
    const uplifts = Object.fromEntries(project.skills.map((item) => [item.skillId, item.uplift]));
    const id = `${career.slug}:${project.title}`;
    evaluate(
      {
        type: 'project',
        id,
        title: project.title,
        reason: `Build ${project.title} to practise ${project.skills.map((item) => item.skillId.replaceAll('_', ' ')).join(', ')}.`,
      },
      student,
      uplifts,
    );
  }
  for (const resource of career.resources) {
    if (!resource.skillUplift || resource.skills.length === 0) continue;
    const uplifts = Object.fromEntries(
      resource.skills.map((skillId) => [skillId, resource.skillUplift ?? 0]),
    );
    evaluate(
      {
        type: 'certification',
        id: `${career.slug}:${resource.title}`,
        title: resource.title,
        reason: `${resource.title} provides structured practice for ${resource.skills.map((skillId) => skillId.replaceAll('_', ' ')).join(', ')}.`,
      },
      student,
      uplifts,
    );
  }
  return actions
    .sort((a, b) => b.deltaPercent - a.deltaPercent || a.title.localeCompare(b.title))
    .slice(0, 5);
}

function resultForCareer(
  student: StudentInput,
  career: Career,
  dataset: EngineDataset,
): CareerResult {
  const current = careerScore(student, career, dataset);
  const projected = careerScore(projectedStudent(student, career, dataset), career, dataset);
  const strengths: CareerResult['strengths'] = [];
  const partial: CareerResult['partial'] = [];
  const gaps: CareerResult['gaps'] = [];
  for (const requirement of current.requirements) {
    const level = current.skillProfiles.get(requirement.skillId)?.level ?? 0;
    const coverage = current.coverages.get(requirement.skillId) ?? 0;
    if (coverage >= 0.9) {
      strengths.push({
        skillId: requirement.skillId,
        level,
        because: current.skillProfiles.get(requirement.skillId)?.sources ?? [],
      });
    } else if (coverage >= 0.25) {
      partial.push({ skillId: requirement.skillId, level, required: requirement.requiredLevel });
    } else {
      gaps.push({
        skillId: requirement.skillId,
        level,
        required: requirement.requiredLevel,
        tier: requirement.tier,
      });
    }
  }
  const matchPercent = roundPercent(current.final);
  const projectedPercent = Math.max(matchPercent, roundPercent(projected.final));
  return {
    careerSlug: career.slug,
    title: career.title,
    matchPercent,
    projectedPercent,
    deltaPercent: projectedPercent - matchPercent,
    confidence: confidenceFor(current, career, dataset),
    strengths,
    partial,
    gaps,
    gateApplied: current.gateApplied,
    nextBestActions: nextActions(student, career, dataset, current),
  };
}

export function recommend(student: StudentInput, dataset: EngineDataset): EngineRecommendation {
  if (student.programSlug !== dataset.program.slug)
    throw new Error('Student program does not match the engine dataset.');
  const semesterLimit = dataset.program.durationSemesters ?? 8;
  if (
    !Number.isInteger(student.currentSemester) ||
    student.currentSemester < 1 ||
    student.currentSemester > semesterLimit
  ) {
    throw new Error(`Current semester must be between 1 and ${semesterLimit}.`);
  }
  const courseIds = new Set(dataset.program.courses.map((course) => courseId(course.title)));
  for (const id of [
    ...Object.keys(student.courseStatus),
    ...Object.keys(student.gradeBand ?? {}),
  ]) {
    if (!courseIds.has(id)) throw new Error(`Unknown course ID: ${id}`);
  }
  // A selected elective may be listed only in an elective pool. It is accepted, but it only
  // affects scores once it also appears as a roadmap course with skill mappings.
  const poolIds = new Set(
    dataset.program.electivePools.flatMap((pool) => pool.courses.map(courseId)),
  );
  for (const id of student.selectedElectives) {
    if (!courseIds.has(id) && !poolIds.has(id)) throw new Error(`Unknown course ID: ${id}`);
  }
  const skillIds = new Set(dataset.skills.map((skill) => skill.id));
  for (const entry of student.selfSkills) {
    if (!skillIds.has(entry.skillId)) throw new Error(`Unknown skill ID: ${entry.skillId}`);
  }
  for (const interest of student.interests ?? []) {
    if (interest.skillId && !skillIds.has(interest.skillId))
      throw new Error(`Unknown skill ID: ${interest.skillId}`);
  }
  const results = dataset.careers
    .map((career) => resultForCareer(student, career, dataset))
    .sort((a, b) => b.matchPercent - a.matchPercent || a.careerSlug.localeCompare(b.careerSlug));
  return { programSlug: student.programSlug, engineVersion: ENGINE_VERSION, results };
}

export function simulate(
  student: StudentInput,
  actions: (
    | { type: 'course'; courseId: string }
    | { type: 'project'; careerSlug: string; projectTitle: string }
    | { type: 'skill'; skillId: string; level: 'aware' | 'working' | 'strong' }
  )[],
  dataset: EngineDataset,
): SimulationDelta[] {
  const before = recommend(student, dataset);
  const simulated: StudentInput = {
    ...student,
    courseStatus: { ...student.courseStatus },
    selfSkills: [...student.selfSkills],
    selectedElectives: [...student.selectedElectives],
  };
  const projectUplifts: Record<string, number> = {};
  for (const action of actions) {
    if (action.type === 'course') {
      const course = dataset.program.courses.find(
        (item) => courseId(item.title) === action.courseId,
      );
      if (!course) throw new Error(`Unknown course action: ${action.courseId}`);
      simulated.courseStatus[action.courseId] = 'completed';
      if (isElective(course, dataset.program)) simulated.selectedElectives.push(action.courseId);
    } else if (action.type === 'skill') {
      simulated.selfSkills.push({
        skillId: action.skillId,
        level: action.level,
        evidence: ['project'],
      });
    } else {
      const career = dataset.careers.find((item) => item.slug === action.careerSlug);
      const project = career?.projectIdeas.find((item) => item.title === action.projectTitle);
      if (!project)
        throw new Error(`Unknown project action: ${action.careerSlug}/${action.projectTitle}`);
      for (const item of project.skills)
        projectUplifts[item.skillId] = (projectUplifts[item.skillId] ?? 0) + item.uplift;
    }
  }
  const after = recommend(simulated, dataset);
  return before.results.map((result) => {
    const career = dataset.careers.find((item) => item.slug === result.careerSlug);
    const withUplift = roundPercent(
      careerScore(simulated, career as Career, dataset, projectUplifts).final,
    );
    const afterPercent = Math.max(
      after.results.find((item) => item.careerSlug === result.careerSlug)?.matchPercent ?? 0,
      withUplift,
    );
    return {
      careerSlug: result.careerSlug,
      beforePercent: result.matchPercent,
      afterPercent,
      deltaPercent: afterPercent - result.matchPercent,
    };
  });
}

function degreeInterestWeights(
  input: DegreeFitInput,
  dataset: DegreeFitDataset,
): Map<string, number> {
  const weights = new Map<string, number>();
  const addWeight = (skillId: string, weight: number) => {
    weights.set(skillId, (weights.get(skillId) ?? 0) + weight);
  };
  for (const interest of input.interests ?? []) {
    if (interest.skillId) {
      addWeight(interest.skillId, interest.weight);
      continue;
    }
    if (!interest.careerFamily) continue;
    const familySkills = new Map<string, number>();
    for (const career of dataset.careers.filter((item) => item.family === interest.careerFamily)) {
      for (const requirement of career.requirements) {
        familySkills.set(
          requirement.skillId,
          (familySkills.get(requirement.skillId) ?? 0) + requirement.weight,
        );
      }
    }
    const totalWeight = [...familySkills.values()].reduce((sum, weight) => sum + weight, 0);
    if (totalWeight > 0) {
      for (const [skillId, weight] of familySkills)
        addWeight(skillId, (interest.weight * weight) / totalWeight);
    }
  }
  return weights;
}

function degreeSelfSkillWeights(input: DegreeFitInput): Map<string, number> {
  const misses = new Map<string, number>();
  for (const skill of input.selfSkills) {
    const evidence = skill.evidence.length ? skill.evidence : ['none' as const];
    const evidenceFactor = Math.max(...evidence.map((item) => EVIDENCE[item]));
    const level = Math.min(0.95, LEVEL[skill.level] * evidenceFactor);
    misses.set(skill.skillId, (misses.get(skill.skillId) ?? 1) * (1 - level));
  }
  return new Map([...misses].map(([skillId, miss]) => [skillId, 1 - miss]));
}

function weightedCurriculumAlignment(
  weights: Map<string, number>,
  exposure: Map<string, number>,
): number {
  const totalWeight = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
  if (totalWeight === 0) return 0;
  return (
    [...weights].reduce(
      (sum, [skillId, weight]) => sum + weight * (exposure.get(skillId) ?? 0),
      0,
    ) / totalWeight
  );
}

export function recommendDegrees(
  input: DegreeFitInput,
  dataset: DegreeFitDataset,
): DegreeFitRecommendation {
  const knownSkills = new Set([
    ...dataset.skills.map((skill) => skill.id),
    ...dataset.courseSkills.map((mapping) => mapping.skillId),
    ...dataset.careers.flatMap((career) =>
      career.requirements.map((requirement) => requirement.skillId),
    ),
  ]);
  for (const skill of input.selfSkills) {
    if (!knownSkills.has(skill.skillId)) throw new Error(`Unknown skill ID: ${skill.skillId}`);
  }
  for (const interest of input.interests ?? []) {
    if (interest.skillId && !knownSkills.has(interest.skillId))
      throw new Error(`Unknown skill ID: ${interest.skillId}`);
    if (
      interest.careerFamily &&
      !dataset.careers.some((career) => career.family === interest.careerFamily)
    ) {
      throw new Error(`Unknown career family: ${interest.careerFamily}`);
    }
  }

  const interestWeights = degreeInterestWeights(input, dataset);
  const selfSkillWeights = degreeSelfSkillWeights(input);
  const skillNames = new Map(dataset.skills.map((skill) => [skill.id, skill.name]));
  const results = dataset.programs.map((program) => {
    const programCourseIds = new Set(program.courses.map((course) => courseId(course.title)));
    const mappedCourseIds = new Set<string>();
    const reviewedCourseIds = new Set<string>();
    const exposure = new Map<string, number>();
    for (const mapping of dataset.courseSkills) {
      if (!programCourseIds.has(mapping.courseId)) continue;
      mappedCourseIds.add(mapping.courseId);
      if (mapping.reviewStatus === 'reviewed') reviewedCourseIds.add(mapping.courseId);
      exposure.set(
        mapping.skillId,
        Math.min(1, (exposure.get(mapping.skillId) ?? 0) + mapping.contribution),
      );
    }
    const interestAlignment = weightedCurriculumAlignment(interestWeights, exposure);
    const skillAlignment = weightedCurriculumAlignment(selfSkillWeights, exposure);
    const hasInterests = interestWeights.size > 0;
    const hasSkills = selfSkillWeights.size > 0;
    const match =
      hasInterests && hasSkills
        ? 0.7 * interestAlignment + 0.3 * skillAlignment
        : hasInterests
          ? interestAlignment
          : skillAlignment;
    const courseCount = programCourseIds.size;
    const mappingCoverage = courseCount > 0 ? mappedCourseIds.size / courseCount : 0;
    const reviewedMappingCoverage = courseCount > 0 ? reviewedCourseIds.size / courseCount : 0;
    const confidence: Confidence =
      program.dataConfidence === 'verified' && reviewedMappingCoverage >= 0.75
        ? 'high'
        : program.dataConfidence !== 'needs_review' && reviewedMappingCoverage >= 0.5
          ? 'medium'
          : 'low';
    const targetSkillIds = new Set([...interestWeights.keys(), ...selfSkillWeights.keys()]);
    const alignedSkills = [...targetSkillIds]
      .filter((skillId) => (exposure.get(skillId) ?? 0) > 0)
      .map((skillId) => ({
        skillId,
        name: skillNames.get(skillId) ?? skillId,
        curriculumCoveragePercent: roundPercent(exposure.get(skillId) ?? 0),
      }))
      .sort(
        (a, b) =>
          b.curriculumCoveragePercent - a.curriculumCoveragePercent || a.name.localeCompare(b.name),
      );
    return {
      programSlug: program.slug,
      name: program.name,
      shortName: program.shortName,
      level: program.level,
      durationSemesters: program.durationSemesters,
      totalCreditHours: program.totalCreditHours,
      dataConfidence: program.dataConfidence,
      confidence,
      matchPercent: roundPercent(match),
      interestAlignmentPercent: roundPercent(interestAlignment),
      skillAlignmentPercent: roundPercent(skillAlignment),
      mappingCoveragePercent: roundPercent(mappingCoverage),
      reviewedMappingCoveragePercent: roundPercent(reviewedMappingCoverage),
      alignedSkills,
    };
  });
  results.sort(
    (a, b) =>
      b.matchPercent - a.matchPercent ||
      b.interestAlignmentPercent - a.interestAlignmentPercent ||
      b.skillAlignmentPercent - a.skillAlignmentPercent ||
      a.name.localeCompare(b.name),
  );
  return { engineVersion: DEGREE_FIT_VERSION, results };
}
