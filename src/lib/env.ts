import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine(
    (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "Must be a PostgreSQL connection URL (postgres:// or postgresql://)",
  );

const optionalPostgresUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  postgresUrlSchema.optional(),
);

const timezoneSchema = z
  .string()
  .trim()
  .min(1)
  .default("Asia/Kolkata")
  .refine((tz) => {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "Must be a valid IANA timezone (for example Asia/Kolkata)");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: postgresUrlSchema,
  DATABASE_URL_TEST: optionalPostgresUrlSchema,
  AI_PROVIDER: z.enum(["anthropic", "openai"]).default("anthropic"),
  AI_MODEL: z.string().trim().optional().default(""),
  ANTHROPIC_API_KEY: z.string().trim().optional().default(""),
  OPENAI_API_KEY: z.string().trim().optional().default(""),
  APP_TIMEZONE: timezoneSchema,
  MAX_AGENT_STEPS: z.coerce.number().int().min(1).max(50).default(8),
  MAX_HISTORY_MESSAGES: z.coerce.number().int().min(1).max(200).default(30),
  MAX_OUTPUT_TOKENS: z.coerce.number().int().min(1).max(32768).default(1024),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type AppEnv = z.infer<typeof envSchema>;

let envFilesLoaded = false;
let cachedEnv: AppEnv | null = null;

/**
 * Loads `.env.local` once when running in Node outside Next.js (e.g. Vitest or drizzle-kit)
 * without overwriting variables already provided by the shell or host environment.
 */
export function loadLocalEnvFiles(): void {
  if (envFilesLoaded) {
    return;
  }
  envFilesLoaded = true;

  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envLocalPath);
  }
}

/**
 * Validates an environment record against `envSchema`.
 * Error messages include only variable names and reasons, never secret values.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => {
        const key = issue.path.join(".") || "env";
        return `${key}: ${issue.message}`;
      })
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  return result.data;
}

/** Returns cached, Zod-validated environment configuration. */
export function getEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv;
  }
  loadLocalEnvFiles();
  cachedEnv = parseEnv(process.env);
  return cachedEnv;
}

/** Returns `DATABASE_URL_TEST` for integration tests and refuses to reuse `DATABASE_URL`. */
export function getTestDatabaseUrl(): string {
  const env = getEnv();
  if (!env.DATABASE_URL_TEST) {
    throw new Error("DATABASE_URL_TEST is required for integration tests.");
  }
  if (env.DATABASE_URL_TEST === env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL_TEST must point to todoagent_test, never the same database as DATABASE_URL.",
    );
  }
  return env.DATABASE_URL_TEST;
}

/** Clears cached env state (for unit tests only). */
export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}
