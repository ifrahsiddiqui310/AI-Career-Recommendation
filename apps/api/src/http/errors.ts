import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "The request is invalid.",
        details: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
    });
    return;
  }
  if (error instanceof HttpError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    });
    return;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  ) {
    response.status(409).json({
      error: { code: "CONFLICT", message: "An account with this email already exists." },
    });
    return;
  }
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status: unknown }).status)
      : 500;
  const safeStatus = Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
  const code = safeStatus === 413 ? "PAYLOAD_TOO_LARGE" : safeStatus === 400 ? "BAD_REQUEST" : "INTERNAL_ERROR";
  const message = safeStatus === 413
    ? "The request body is too large."
    : safeStatus === 400
      ? "The request could not be parsed."
      : "An unexpected error occurred.";
  response.status(safeStatus).json({ error: { code, message } });
};
