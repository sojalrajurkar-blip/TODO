import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, fromZodError } from "./errors";
import { logger } from "./logger";

export interface RouteHandlerContext<TParams = Record<string, string>> {
  requestId: string;
  params: TParams;
}

export type RouteContextArg<TParams = Record<string, string>> = {
  params: Promise<TParams>;
};

export interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/** Builds a JSON response with the given HTTP status. */
export function jsonResponse<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

/** Builds a 204 No Content response. */
export function noContentResponse(): Response {
  return new Response(null, { status: 204 });
}

/** Maps thrown errors into the standard `{ error: { code, message, details? } }` shape. */
export function mapErrorToResponse(error: unknown, requestId: string, route: string): NextResponse {
  if (error instanceof ZodError) {
    const validationErr = fromZodError(error);
    return NextResponse.json<ErrorResponseBody>(
      {
        error: {
          code: validationErr.code,
          message: validationErr.message,
          details: validationErr.details,
        },
      },
      { status: validationErr.status, headers: { "X-Request-Id": requestId } },
    );
  }

  if (error instanceof AppError) {
    if (error.status >= 500) {
      logger.error("Application error", {
        requestId,
        route,
        code: error.code,
        status: error.status,
        errorMessage: error.message,
      });
    }
    return NextResponse.json<ErrorResponseBody>(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.status, headers: { "X-Request-Id": requestId } },
    );
  }

  logger.error("Unhandled route error", {
    requestId,
    route,
    error:
      error instanceof Error
        ? { name: error.name, message: error.message, stack: error.stack }
        : String(error),
  });

  return NextResponse.json<ErrorResponseBody>(
    {
      error: {
        code: "INTERNAL",
        message: "An unexpected error occurred.",
      },
    },
    { status: 500, headers: { "X-Request-Id": requestId } },
  );
}

/**
 * Wraps an App Router handler with request-id generation, structured request logging,
 * and centralized error mapping (`ARCHITECTURE.md` section 9).
 */
export function handleRoute<TParams = Record<string, string>>(
  handler: (request: Request, ctx: RouteHandlerContext<TParams>) => Promise<Response>,
) {
  return async (request: Request, routeContext?: RouteContextArg<TParams>): Promise<Response> => {
    const requestId = crypto.randomUUID();
    const startedAt = Date.now();
    const url = new URL(request.url);
    const route = `${request.method} ${url.pathname}`;

    try {
      const params = routeContext?.params ? await routeContext.params : ({} as TParams);
      const response = await handler(request, { requestId, params });
      response.headers.set("X-Request-Id", requestId);

      logger.info("Request completed", {
        requestId,
        route,
        status: response.status,
        durationMs: Date.now() - startedAt,
      });

      return response;
    } catch (error) {
      const response = mapErrorToResponse(error, requestId, route);
      logger.warn("Request failed", {
        requestId,
        route,
        status: response.status,
        durationMs: Date.now() - startedAt,
      });
      return response;
    }
  };
}
