import type { DegreeFitDataset, EngineDataset, StudentInput } from '@tracepath/engine';

export type JsonRecord = Record<string, unknown>;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
  passwordHash?: string;
}

export interface ProfileRecord extends JsonRecord {
  id?: string;
  userId?: string;
  anonymousToken?: string;
  programId: string;
  currentSemester: number;
  courseStatus: unknown[];
  selectedElectives: string[];
  selfSkills: unknown[];
  interests: string[];
  updatedAt: Date;
}

export interface DataRepository {
  getPrograms(): Promise<JsonRecord[]>;
  getProgram(slug: string): Promise<JsonRecord | null>;
  getSkills(): Promise<JsonRecord[]>;
  getCareers(): Promise<JsonRecord[]>;
  getCareer(slug: string): Promise<JsonRecord | null>;
  getDataVersion(): Promise<string | null>;
  getEngineDataset(programSlug: string): Promise<EngineDataset | null>;
  getDegreeFitDataset(): Promise<DegreeFitDataset | null>;
  createRecommendation(input: {
    userId?: string;
    profileSnapshot: StudentInput;
    engineVersion: string;
    dataVersion: string;
    results: unknown[];
    expiresAt: Date;
  }): Promise<string>;
  getRecommendation(id: string): Promise<JsonRecord | null>;
  deleteRecommendation(id: string): Promise<boolean>;
  findUserByEmail(email: string): Promise<AuthUser | null>;
  findUserById(id: string): Promise<AuthUser | null>;
  findUserByIdWithPasswordHash(id: string): Promise<AuthUser | null>;
  createUser(input: { email: string; passwordHash: string; name: string }): Promise<AuthUser>;
  deleteAccount(id: string, anonymousToken?: string): Promise<boolean>;
  getProfile(owner: { userId?: string; anonymousToken?: string }): Promise<ProfileRecord | null>;
  saveProfile(
    owner: { userId?: string; anonymousToken?: string },
    profile: Omit<ProfileRecord, 'id' | 'updatedAt' | 'userId' | 'anonymousToken'>,
  ): Promise<ProfileRecord>;
}
