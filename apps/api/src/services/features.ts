import { FeatureFlagsSchema } from "@tracepath/shared";
import { config } from "../config.js";

export const featureFlags = FeatureFlagsSchema.parse({
  whatIf: config.ENABLE_WHAT_IF,
  electiveAdvisor: config.ENABLE_ELECTIVE_ADVISOR,
  llmExplanations: config.ENABLE_LLM_EXPLANATIONS && Boolean(config.NVIDIA_API_KEY),
  semanticSkills: config.ENABLE_SEMANTIC_SKILLS && Boolean(config.NVIDIA_API_KEY),
  pdfExport: config.ENABLE_PDF_EXPORT,
  feedback: config.ENABLE_FEEDBACK,
  adminConsole: config.ENABLE_ADMIN_CONSOLE,
});
