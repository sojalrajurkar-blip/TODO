import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll } from "vitest";
import { closeDbPool, createDbClient } from "@/db/client";
import { getTestDatabaseUrl, loadLocalEnvFiles, resetEnvCacheForTests } from "@/lib/env";

loadLocalEnvFiles();
const testDatabaseUrl = getTestDatabaseUrl();

// Point all server modules (`getDb()`) at `todoagent_test` for integration tests.
process.env.DATABASE_URL = testDatabaseUrl;
resetEnvCacheForTests();

beforeAll(async () => {
  const { pool, db } = createDbClient(testDatabaseUrl);
  try {
    await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
  } finally {
    await pool.end();
  }
});

afterAll(async () => {
  await closeDbPool();
});
