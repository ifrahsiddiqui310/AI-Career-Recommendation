import type { StudentInput } from "./api.js";

export interface IntakeDraft {
  step: number;
  programSlug: string;
  currentSemester: number;
  courseStatus: StudentInput["courseStatus"];
  selectedElectives: string[];
  selfSkills: StudentInput["selfSkills"];
  interests: NonNullable<StudentInput["interests"]>;
}

const STORAGE_KEY = "tracepath.intake.v1";
export const emptyDraft: IntakeDraft = { step: 0, programSlug: "bs-embedded-systems", currentSemester: 1, courseStatus: {}, selectedElectives: [], selfSkills: [], interests: [] };

export function readDraft(): IntakeDraft {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (typeof value !== "object" || value === null) return emptyDraft;
    return { ...emptyDraft, ...(value as Partial<IntakeDraft>) };
  } catch { return emptyDraft; }
}
export function saveDraft(draft: IntakeDraft): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(draft)); } catch { /* Storage can be disabled in private browsing. */ }
}
export function clearDraft(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* The next visit can start a fresh draft. */ }
}
