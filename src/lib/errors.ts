import { z, type ZodError } from "zod";

export type ErrorCode =
  "VALIDATION_ERROR" | "NOT_FOUND" | "CONFLICT" | "RATE_LIMITED" | "MODEL_UNAVAILABLE" | "INTERNAL";

/** Base application error mapped cleanly to HTTP responses by `handleRoute`. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, status: number, message: string, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid request data", details?: unknown) {
    super("VALIDATION_ERROR", 400, message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super("NOT_FOUND", 404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflict with current resource state") {
    super("CONFLICT", 409, message);
  }
}

export class ModelUnavailableError extends AppError {
  constructor(message = "AI model is temporarily unavailable. Please try again.") {
    super("MODEL_UNAVAILABLE", 503, message);
  }
}

export class InternalError extends AppError {
  constructor(message = "An unexpected error occurred.") {
    super("INTERNAL", 500, message);
  }
}

/** Converts a Zod validation error into a `ValidationError` with field-level details. */
export function fromZodError(error: ZodError): ValidationError {
  const flattened = z.flattenError(error);
  return new ValidationError("Invalid request data", flattened.fieldErrors);
}
