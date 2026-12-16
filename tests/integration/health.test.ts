import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";
import { getDb } from "@/db/client";
import { getEnv } from "@/lib/env";

describe("Integration: database and /api/health", () => {
  it("runs against todoagent_test and has tasks table migrated", async () => {
    const env = getEnv();
    expect(new URL(env.DATABASE_URL).pathname).toBe("/todoagent_test");

    const db = getDb();
    const res = await db.execute(sql`SELECT to_regclass('public.tasks') AS table_name`);
    expect(res.rows[0]?.table_name).toBe("tasks");
  });

  it("GET /api/health returns 200 with connected database", async () => {
    const response = await GET(new Request("http://localhost:3000/api/health"));
    expect(response.status).toBe(200);
    expect(response.headers.get("X-Request-Id")).toBeTruthy();

    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.database).toBe("connected");
    expect(typeof body.timestamp).toBe("string");
  });
});
