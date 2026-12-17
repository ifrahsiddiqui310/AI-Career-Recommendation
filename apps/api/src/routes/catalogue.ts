import { Router } from "express";
import { z } from "zod";
import type { DataRepository } from "../types.js";
import { HttpError } from "../http/errors.js";
import { featureFlags } from "../services/features.js";

const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const cache = "public, max-age=300, stale-while-revalidate=600";

export function catalogueRouter(repository: DataRepository): Router {
  const router = Router();
  router.get("/features", (_request, response) => response.json(featureFlags));
  router.get("/health", async (_request, response) => {
    response.json({ status: "ok", dataVersion: await repository.getDataVersion() });
  });
  router.get("/programs", async (_request, response) => {
    response.setHeader("Cache-Control", cache);
    response.json(await repository.getPrograms());
  });
  router.get("/programs/:slug", async (request, response) => {
    const slug = SlugSchema.parse(request.params.slug);
    const program = await repository.getProgram(slug);
    if (!program) throw new HttpError(404, "NOT_FOUND", "Program not found.");
    response.setHeader("Cache-Control", cache);
    response.json(program);
  });
  router.get("/skills", async (_request, response) => {
    response.setHeader("Cache-Control", cache);
    response.json(await repository.getSkills());
  });
  router.get("/careers", async (_request, response) => {
    response.setHeader("Cache-Control", cache);
    response.json(await repository.getCareers());
  });
  router.get("/careers/:slug", async (request, response) => {
    const slug = SlugSchema.parse(request.params.slug);
    const career = await repository.getCareer(slug);
    if (!career) throw new HttpError(404, "NOT_FOUND", "Career not found.");
    response.setHeader("Cache-Control", cache);
    response.json(career);
  });
  return router;
}
