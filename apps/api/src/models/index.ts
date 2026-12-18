import mongoose, { Schema, model } from 'mongoose';

const options = { timestamps: false as const, versionKey: false as const };
const provenance = {
  sourceUrl: { type: String, required: true },
  verifiedAt: { type: String, required: true },
  dataConfidence: { type: String, enum: ['verified', 'partial', 'needs_review'], required: true },
};

const universitySchema = new Schema(
  {
    slug: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    siteUrl: { type: String, required: true },
    ...provenance,
  },
  { ...options, collection: 'universities' },
);
const departmentSchema = new Schema(
  {
    university: { type: String, required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    faculty: { type: String, required: true },
    siteUrl: { type: String, required: true },
    sourceUrl: { type: String, required: true },
    verifiedAt: { type: String, required: true },
    dataConfidence: { type: String, required: true },
  },
  { ...options, collection: 'departments' },
);
departmentSchema.index({ university: 1, slug: 1 }, { unique: true });
const courseSchema = new Schema(
  {
    slug: { type: String, unique: true, required: true },
    title: { type: String, required: true },
    kind: { type: String, required: true },
    defaultCreditHours: { type: Number },
    sourceUrl: { type: String, required: true },
    verifiedAt: { type: String, required: true },
    dataConfidence: { type: String, required: true },
  },
  { ...options, collection: 'courses' },
);
const courseSkillSchema = new Schema(
  {
    courseId: { type: String, required: true },
    skillId: { type: String, required: true },
    contribution: { type: Number, min: 0, max: 1, required: true },
    rationale: { type: String, required: true },
    reviewStatus: { type: String, enum: ['draft', 'reviewed'], required: true },
    reviewedBy: { type: String },
    reviewedAt: { type: String },
    sourceUrl: { type: String, required: true },
    verifiedAt: { type: String, required: true },
    dataConfidence: { type: String, required: true },
  },
  { ...options, collection: 'courseSkills' },
);
courseSkillSchema.index({ courseId: 1, skillId: 1 }, { unique: true });

const programSchema = new Schema(
  {
    slug: { type: String, unique: true, index: true, required: true },
    university: { type: String, required: true },
    department: { type: Schema.Types.Mixed, required: true },
    name: { type: String, required: true },
    shortName: { type: String, required: true },
    level: { type: String, enum: ['BS', 'ADP', 'BET'], required: true },
    durationSemesters: { type: Number, required: true },
    totalCreditHours: { type: Number, default: null },
    admissionNote: { type: String },
    description: { type: String },
    needsReview: { type: Boolean },
    courses: { type: [Schema.Types.Mixed], default: [] },
    electivePools: { type: [Schema.Types.Mixed], default: [] },
    ...provenance,
  },
  { ...options, collection: 'programs' },
);

const skillSchema = new Schema(
  {
    id: { type: String, unique: true, index: true, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    rubric: { type: Schema.Types.Mixed, required: true },
    reviewStatus: { type: String, enum: ['draft', 'reviewed'], default: 'draft' },
    ...provenance,
  },
  { ...options, collection: 'skills' },
);

const careerSchema = new Schema(
  {
    slug: { type: String, unique: true, index: true, required: true },
    title: { type: String, required: true },
    family: { type: String, required: true },
    summary: { type: String, required: true },
    requirements: { type: [Schema.Types.Mixed], default: [] },
    pathSteps: { type: [String], default: [] },
    projectIdeas: { type: [Schema.Types.Mixed], default: [] },
    resources: { type: [Schema.Types.Mixed], default: [] },
    evidenceNotes: { type: [Schema.Types.Mixed], default: [] },
    evidenceNotesTodo: { type: Boolean, default: true },
    conditionalBonus: { type: String, enum: ['highest_domain_skill'] },
    reviewStatus: { type: String, enum: ['draft', 'reviewed'], required: true },
    ...provenance,
  },
  { ...options, collection: 'careers' },
);

const userSchema = new Schema(
  {
    email: { type: String, unique: true, index: true, lowercase: true, required: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], default: 'student', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { ...options, collection: 'users' },
);

const profileSchema = new Schema(
  {
    userId: { type: String, index: true, sparse: true, unique: true },
    anonymousToken: { type: String, index: true, sparse: true, unique: true, select: false },
    programId: { type: String, required: true },
    currentSemester: { type: Number, required: true },
    courseStatus: { type: [Schema.Types.Mixed], default: [] },
    selectedElectives: { type: [String], default: [] },
    selfSkills: { type: [Schema.Types.Mixed], default: [] },
    interests: { type: [String], default: [] },
    updatedAt: { type: Date, default: Date.now },
  },
  { ...options, collection: 'profiles' },
);

const recommendationSchema = new Schema(
  {
    userId: { type: String, index: true, sparse: true },
    profileSnapshot: { type: Schema.Types.Mixed, required: true },
    engineVersion: { type: String, required: true },
    dataVersion: { type: String, required: true },
    results: { type: [Schema.Types.Mixed], default: [] },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { ...options, collection: 'recommendations' },
);

const feedbackSchema = new Schema(
  {
    recommendationId: { type: String, required: true },
    careerSlug: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    agrees: { type: Boolean, required: true },
    comment: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { ...options, collection: 'feedback' },
);

const auditLogSchema = new Schema(
  {
    actorId: { type: String, required: true, index: true },
    action: { type: String, required: true },
    target: { type: String, required: true },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { ...options, collection: 'auditLogs' },
);

const explanationCacheSchema = new Schema(
  {
    key: { type: String, unique: true, required: true },
    value: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { ...options, collection: 'explanationCache' },
);

const programCourseSchema = new Schema(
  {
    programId: { type: String, required: true },
    courseId: { type: String, required: true },
    semester: { type: Number, default: null },
    creditHours: { type: Number, default: null },
    kind: { type: String, required: true },
    placementVerified: { type: Boolean, required: true },
    needsReview: { type: Boolean, default: false },
    sourceUrl: { type: String, required: true },
    verifiedAt: { type: String, required: true },
    dataConfidence: { type: String, enum: ['verified', 'partial', 'needs_review'], required: true },
  },
  { ...options, collection: 'programCourses' },
);
programCourseSchema.index({ programId: 1, semester: 1 });

export const ProgramModel = model('Program', programSchema);
export const UniversityModel = model('University', universitySchema);
export const DepartmentModel = model('Department', departmentSchema);
export const CourseModel = model('Course', courseSchema);
export const CourseSkillModel = model('CourseSkill', courseSkillSchema);
export const SkillModel = model('Skill', skillSchema);
export const CareerModel = model('Career', careerSchema);
export const UserModel = model('User', userSchema);
export const ProfileModel = model('Profile', profileSchema);
export const RecommendationModel = model('Recommendation', recommendationSchema);
export const FeedbackModel = model('Feedback', feedbackSchema);
export const AuditLogModel = model('AuditLog', auditLogSchema);
export const ExplanationCacheModel = model('ExplanationCache', explanationCacheSchema);
export const ProgramCourseModel = model('ProgramCourse', programCourseSchema);
export const isDatabaseReady = (): boolean => mongoose.connection.readyState === 1;
