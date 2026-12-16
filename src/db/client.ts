import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

interface DbGlobalCache {
  pool?: Pool;
  db?: AppDatabase;
  connectionString?: string;
}

const globalForDb = globalThis as typeof globalThis & {
  __todoAgentDb?: DbGlobalCache;
};

/** Creates an isolated Drizzle + pg.Pool pair for a specific connection string (e.g. tests). */
export function createDbClient(connectionString: string): { pool: Pool; db: AppDatabase } {
  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });
  return { pool, db };
}

/** Returns the singleton Drizzle database client backed by `DATABASE_URL`. */
export function getDb(): AppDatabase {
  const { DATABASE_URL } = getEnv();

  if (!globalForDb.__todoAgentDb) {
    globalForDb.__todoAgentDb = {};
  }

  const cache = globalForDb.__todoAgentDb;
  if (cache.db && cache.connectionString === DATABASE_URL) {
    return cache.db;
  }

  const { pool, db } = createDbClient(DATABASE_URL);
  cache.pool = pool;
  cache.db = db;
  cache.connectionString = DATABASE_URL;
  return db;
}

/** Checks PostgreSQL connectivity by running a lightweight `SELECT 1`. */
export async function checkDatabaseConnection(database: AppDatabase = getDb()): Promise<boolean> {
  await database.execute(sql`SELECT 1`);
  return true;
}

/** Closes the cached singleton pool if open (useful in scripts/tests). */
export async function closeDbPool(): Promise<void> {
  const pool = globalForDb.__todoAgentDb?.pool;
  if (pool) {
    await pool.end();
    globalForDb.__todoAgentDb = undefined;
  }
}
