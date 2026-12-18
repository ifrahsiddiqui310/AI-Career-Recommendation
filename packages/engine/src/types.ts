export type SkillId = string;
export type CourseId = string;
export type Tier = 'core' | 'important' | 'bonus';
export type Confidence = 'high' | 'medium' | 'low';
export type Evidence = 'project' | 'internship' | 'certification' | 'coursework' | 'none';
export type CourseStatus = 'completed' | 'in_progress' | 'planned' | 'skipped';

export interface StudentInput {
  programSlug: string;
  currentSemester: number;
  courseStatus: Record<CourseId, CourseStatus>;
  selectedElectives: CourseId[];
  gradeBand?: Record<CourseId, 'A' | 'B' | 'C' | 'D'> | undefined;
  selfSkills: { skillId: SkillId; level: 'aware' | 'working' | 'strong'; evidence: Evidence[] }[];
  interests?:
    | { skillId?: SkillId | undefined; careerFamily?: string | undefined; weight: 1 | 2 | 3 }[]
    | undefined;
}

export interface ProgramCourse {
  title: string;
  semester: number | null;
  creditHours: number | null;
  kind: 'general' | 'math' | 'core' | 'lab' | 'elective' | 'project';
  placementVerified: boolean;
  needsReview?: boolean;
}

export interface ElectivePool {
  name: string;
  pickCount: number | null;
  courses: string[];
}

export interface Program {
  slug: string;
  durationSemesters?: number;
  dataConfidence: 'verified' | 'partial' | 'needs_review';
  courses: ProgramCourse[];
  electivePools: ElectivePool[];
}

export interface CourseSkillMapping {
  courseId: CourseId;
  skillId: SkillId;
  contribution: number;
  rationale?: string;
}

export interface CareerRequirement {
  skillId: SkillId;
  tier: Tier;
  weight: number;
  requiredLevel: number;
}

export interface CareerProject {
  title: string;
  skills: { skillId: SkillId; uplift: number }[];
}

export interface Career {
  slug: string;
  title: string;
  family: string;
  requirements: CareerRequirement[];
  projectIdeas: CareerProject[];
  resources: { title: string; url: string; skills: string[]; skillUplift?: number }[];
  conditionalBonus?: 'highest_domain_skill';
}

export interface EngineDataset {
  program: Program;
  skills: { id: SkillId; name: string }[];
  courseSkills: CourseSkillMapping[];
  careers: Career[];
}

export type SourceRef =
  | {
      type: 'course';
      courseId: CourseId;
      courseTitle: string;
      status: CourseStatus;
      contribution: number;
      gradeBand?: 'A' | 'B' | 'C' | 'D';
    }
  | { type: 'self'; evidence: Evidence[]; level: number };

export interface Action {
  type: 'course' | 'elective' | 'project' | 'certification';
  id: string;
  title: string;
  reason: string;
  deltaPercent: number;
}

export interface CareerResult {
  careerSlug: string;
  title: string;
  matchPercent: number;
  projectedPercent: number;
  deltaPercent: number;
  confidence: Confidence;
  strengths: { skillId: SkillId; level: number; because: SourceRef[] }[];
  partial: { skillId: SkillId; level: number; required: number }[];
  gaps: { skillId: SkillId; level: number; required: number; tier: Tier }[];
  gateApplied: boolean;
  nextBestActions: Action[];
}

export interface EngineRecommendation {
  programSlug: string;
  engineVersion: string;
  results: CareerResult[];
}

export interface DegreeFitInput {
  selfSkills: { skillId: SkillId; level: 'aware' | 'working' | 'strong'; evidence: Evidence[] }[];
  interests?:
    | { skillId?: SkillId | undefined; careerFamily?: string | undefined; weight: 1 | 2 | 3 }[]
    | undefined;
}

export interface DegreeFitProgram {
  slug: string;
  name: string;
  shortName: string;
  level: 'BS' | 'ADP' | 'BET';
  durationSemesters: number;
  totalCreditHours: number | null;
  dataConfidence: 'verified' | 'partial' | 'needs_review';
  courses: ProgramCourse[];
}

export interface DegreeFitDataset {
  programs: DegreeFitProgram[];
  skills: { id: SkillId; name: string }[];
  courseSkills: (CourseSkillMapping & { reviewStatus?: 'draft' | 'reviewed' })[];
  careers: Pick<Career, 'family' | 'requirements'>[];
}

export interface DegreeFitResult {
  programSlug: string;
  name: string;
  shortName: string;
  level: 'BS' | 'ADP' | 'BET';
  durationSemesters: number;
  totalCreditHours: number | null;
  dataConfidence: 'verified' | 'partial' | 'needs_review';
  confidence: Confidence;
  matchPercent: number;
  interestAlignmentPercent: number;
  skillAlignmentPercent: number;
  mappingCoveragePercent: number;
  reviewedMappingCoveragePercent: number;
  alignedSkills: { skillId: SkillId; name: string; curriculumCoveragePercent: number }[];
}

export interface DegreeFitRecommendation {
  engineVersion: string;
  results: DegreeFitResult[];
}

export interface SimulationDelta {
  careerSlug: string;
  beforePercent: number;
  afterPercent: number;
  deltaPercent: number;
}
