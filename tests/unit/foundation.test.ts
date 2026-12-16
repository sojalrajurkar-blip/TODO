import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { getCurrentUserId } from "@/lib/current-user";
import { parseEnv } from "@/lib/env";
import { NotFoundError, ValidationError, fromZodError } from "@/lib/errors";
import { handleRoute, jsonResponse } from "@/lib/http";
import { HealthService } from "@/services/health.service";

describe("Phase 0 Foundation (NFR-PORT-001, NFR-MAINT-001)", () => {
  describe("parseEnv", () => {
    it("accepts valid config and applies defaults", () => {
      const env = parseEnv({
        DATABASE_URL: "postgres://postgres:pass@localhost:5432/todoagent_dev",
      });

      expect(env.AI_PROVIDER).toBe("anthropic");
      expect(env.APP_TIMEZONE).toBe("Asia/Kolkata");
      expect(env.MAX_AGENT_STEPS).toBe(8);
      expect(env.MAX_HISTORY_MESSAGES).toBe(30);
      expect(env.MAX_OUTPUT_TOKENS).toBe(1024);
      expect(env.LOG_LEVEL).toBe("info");
    });

    it("rejects non-postgres URLs without leaking values", () => {
      const secret = "super-secret-value-123";
      expect(() =>
        parseEnv({
          DATABASE_URL: `http://user:${secret}@localhost:5432/db`,
        }),
      ).toThrowError(/DATABASE_URL/);

      try {
        parseEnv({ DATABASE_URL: `http://user:${secret}@localhost:5432/db` });
      } catch (err) {
        expect((err as Error).message).not.toContain(secret);
      }
    });

    it("rejects invalid IANA timezones", () => {
      expect(() =>
        parseEnv({
          DATABASE_URL: "postgres://postgres:pass@localhost:5432/todoagent_dev",
          APP_TIMEZONE: "Mars/Olympus_Mons",
        }),
      ).toThrowError(/APP_TIMEZONE/);
    });
  });

  describe("errors and handleRoute", () => {
    it("maps ZodError via fromZodError with field details", () => {
      const schema = z.object({ title: z.string().min(1) });
      const parsed = schema.safeParse({ title: "" });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const err = fromZodError(parsed.error);
        expect(err).toBeInstanceOf(ValidationError);
        expect(err.status).toBe(400);
        expect(err.code).toBe("VALIDATION_ERROR");
      }
    });

    it("maps AppError subclasses cleanly and attaches X-Request-Id", async () => {
      const route = handleRoute(async () => {
        throw new NotFoundError("Task missing");
      });

      const res = await route(new Request("http://localhost:3000/api/tasks/1"));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Request-Id")).toBeTruthy();
      expect(await res.json()).toEqual({
        error: { code: "NOT_FOUND", message: "Task missing" },
      });
    });

    it("hides internal error details from clients on unexpected failures", async () => {
      const route = handleRoute(async () => {
        throw new Error("pg raw password leak detail");
      });

      const res = await route(new Request("http://localhost:3000/api/tasks"));
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body).toEqual({
        error: { code: "INTERNAL", message: "An unexpected error occurred." },
      });
      expect(JSON.stringify(body)).not.toContain("pg raw password");
    });

    it("returns success response with X-Request-Id", async () => {
      const route = handleRoute(async () => jsonResponse({ ok: true }, 200));
      const res = await route(new Request("http://localhost:3000/api/health"));
      expect(res.status).toBe(200);
      expect(res.headers.get("X-Request-Id")).toBeTruthy();
      expect(await res.json()).toEqual({ ok: true });
    });
  });

  describe("getCurrentUserId", () => {
    it("returns constant local-user for v1", () => {
      expect(getCurrentUserId()).toBe("local-user");
    });
  });

  describe("HealthService", () => {
    it("returns ok when repository ping succeeds", async () => {
      const service = new HealthService({ pingDatabase: vi.fn().mockResolvedValue(true) });
      const result = await service.check();
      expect(result.status).toBe("ok");
      expect(result.database).toBe("connected");
    });

    it("returns degraded when repository ping fails", async () => {
      const service = new HealthService({
        pingDatabase: vi.fn().mockRejectedValue(new Error("connection refused")),
      });
      const result = await service.check();
      expect(result.status).toBe("degraded");
      expect(result.database).toBe("down");
    });
  });
});
