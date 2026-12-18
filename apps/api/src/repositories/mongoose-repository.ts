import mongoose from 'mongoose';
import { Confidence } from '@tracepath/shared';
import {
  AuditLogModel,
  CareerModel,
  CourseSkillModel,
  FeedbackModel,
  ProfileModel,
  ProgramModel,
  RecommendationModel,
  SkillModel,
  UserModel,
} from '../models/index.js';
import type { DegreeFitDataset, EngineDataset } from '@tracepath/engine';
import type { AuthUser, DataRepository, JsonRecord, ProfileRecord } from '../types.js';

const plain = (value: unknown, stripSeedMetadata = false): JsonRecord => {
  const serialized = JSON.stringify(value);
  if (!serialized) return {};
  const record = JSON.parse(serialized) as JsonRecord;
  delete record._id;
  delete record.__v;
  if (stripSeedMetadata) delete record.dataVersion;
  return record;
};

export const mongooseRepository: DataRepository = {
  async getPrograms() {
    return (await ProgramModel.find().sort({ name: 1 }).lean().exec()).map((item) =>
      plain(item, true),
    );
  },
  async getProgram(slug) {
    const value = await ProgramModel.findOne({ slug }).lean().exec();
    return value ? plain(value, true) : null;
  },
  async getSkills() {
    return (await SkillModel.find().sort({ category: 1, name: 1 }).lean().exec()).map((item) =>
      plain(item, true),
    );
  },
  async getCareers() {
    return (await CareerModel.find().sort({ title: 1 }).lean().exec()).map((item) =>
      plain(item, true),
    );
  },
  async getCareer(slug) {
    const value = await CareerModel.findOne({ slug }).lean().exec();
    return value ? plain(value, true) : null;
  },
  async getDataVersion() {
    if (mongoose.connection.readyState !== 1) return null;
    const value = await mongoose.connection.collection('_metadata').findOne({ key: 'dataVersion' });
    return typeof value?.value === 'string' ? value.value : null;
  },
  async getEngineDataset(programSlug) {
    const [program, skills, courseSkills, careers] = await Promise.all([
      ProgramModel.findOne({ slug: programSlug }).lean().exec(),
      SkillModel.find().lean().exec(),
      CourseSkillModel.find().lean().exec(),
      CareerModel.find().lean().exec(),
    ]);
    if (!program) return null;
    return {
      program: {
        slug: program.slug,
        durationSemesters: program.durationSemesters,
        dataConfidence: program.dataConfidence,
        courses: program.courses,
        electivePools: program.electivePools,
      },
      skills: skills.map((skill) => ({ id: skill.id, name: skill.name })),
      courseSkills: courseSkills.map((mapping) => ({
        courseId: mapping.courseId,
        skillId: mapping.skillId,
        contribution: mapping.contribution,
        rationale: mapping.rationale,
      })),
      careers: careers.map((career) => ({
        slug: career.slug,
        title: career.title,
        family: career.family,
        requirements: career.requirements,
        projectIdeas: career.projectIdeas,
        resources: career.resources,
        ...(career.conditionalBonus ? { conditionalBonus: career.conditionalBonus } : {}),
      })),
    } as EngineDataset;
  },
  async getDegreeFitDataset() {
    const [programs, skills, courseSkills, careers] = await Promise.all([
      ProgramModel.find().lean().exec(),
      SkillModel.find().lean().exec(),
      CourseSkillModel.find().lean().exec(),
      CareerModel.find().lean().exec(),
    ]);
    if (programs.length === 0) return null;
    const dataset: DegreeFitDataset = {
      programs: programs.map((program) => ({
        slug: program.slug,
        name: program.name,
        shortName: program.shortName,
        level: program.level,
        durationSemesters: program.durationSemesters,
        totalCreditHours: program.totalCreditHours ?? null,
        dataConfidence: Confidence.parse(program.dataConfidence),
        courses: program.courses,
      })),
      skills: skills.map((skill) => ({ id: skill.id, name: skill.name })),
      courseSkills: courseSkills.map((mapping) => ({
        courseId: mapping.courseId,
        skillId: mapping.skillId,
        contribution: mapping.contribution,
        reviewStatus: mapping.reviewStatus,
      })),
      careers: careers.map((career) => ({
        family: career.family,
        requirements: career.requirements,
      })),
    };
    return dataset;
  },
  async createRecommendation(input) {
    const value = await RecommendationModel.create({ ...input, createdAt: new Date() });
    return String(value._id);
  },
  async getRecommendation(id) {
    const value = await RecommendationModel.findById(id).lean().exec();
    return value ? plain(value) : null;
  },
  async deleteRecommendation(id) {
    const result = await RecommendationModel.deleteOne({ _id: id }).exec();
    return result.deletedCount > 0;
  },
  async findUserByEmail(email) {
    const value = await UserModel.findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .lean()
      .exec();
    return value
      ? {
          id: String(value._id),
          email: value.email,
          name: value.name,
          role: value.role as AuthUser['role'],
          passwordHash: value.passwordHash,
        }
      : null;
  },
  async findUserById(id) {
    const value = await UserModel.findById(id).lean().exec();
    return value
      ? {
          id: String(value._id),
          email: value.email,
          name: value.name,
          role: value.role as AuthUser['role'],
        }
      : null;
  },
  async findUserByIdWithPasswordHash(id) {
    const value = await UserModel.findById(id).select('+passwordHash').lean().exec();
    return value
      ? {
          id: String(value._id),
          email: value.email,
          name: value.name,
          role: value.role as AuthUser['role'],
          passwordHash: value.passwordHash,
        }
      : null;
  },
  async createUser(input) {
    const value = await UserModel.create({ ...input, role: 'student' });
    return {
      id: String(value._id),
      email: value.email,
      name: value.name,
      role: value.role as AuthUser['role'],
    };
  },
  async deleteAccount(id, anonymousToken) {
    // Keep the user until dependent records are gone so a failed cascade can be retried.
    const recommendations = await RecommendationModel.find({ userId: id })
      .select('_id')
      .lean()
      .exec();
    const recommendationIds = recommendations.map((recommendation) => String(recommendation._id));
    if (recommendationIds.length > 0) {
      await FeedbackModel.deleteMany({ recommendationId: { $in: recommendationIds } }).exec();
    }
    await RecommendationModel.deleteMany({ userId: id }).exec();
    await ProfileModel.deleteMany({
      $or: [{ userId: id }, ...(anonymousToken ? [{ anonymousToken }] : [])],
    }).exec();
    await AuditLogModel.deleteMany({ actorId: id }).exec();
    const result = await UserModel.deleteOne({ _id: id }).exec();
    return result.deletedCount > 0;
  },
  async getProfile(owner) {
    const value = await ProfileModel.findOne(owner).select('+anonymousToken').lean().exec();
    return value ? ({ ...plain(value), id: String(value._id) } as ProfileRecord) : null;
  },
  async saveProfile(owner, profile) {
    const value = await ProfileModel.findOneAndUpdate(
      owner,
      { $set: { ...profile, ...owner, updatedAt: new Date() } },
      { new: true, upsert: true, runValidators: true },
    )
      .select('+anonymousToken')
      .lean()
      .exec();
    if (!value) throw new Error('Profile could not be saved');
    return { ...plain(value), id: String(value._id) } as ProfileRecord;
  },
};
