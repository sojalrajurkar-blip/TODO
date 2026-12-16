import { logger } from "@/lib/logger";
import { healthRepository, type HealthRepository } from "@/repositories/health.repository";

export interface HealthStatus {
  status: "ok" | "degraded";
  database: "connected" | "down";
  timestamp: string;
}

export class HealthService {
  constructor(private readonly repo: HealthRepository = healthRepository) {}

  async check(): Promise<HealthStatus> {
    const timestamp = new Date().toISOString();
    try {
      await this.repo.pingDatabase();
      return {
        status: "ok",
        database: "connected",
        timestamp,
      };
    } catch (error) {
      logger.error("Database health check failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        status: "degraded",
        database: "down",
        timestamp,
      };
    }
  }
}

export const healthService = new HealthService();
