import { checkDatabaseConnection } from "@/db/client";

export interface HealthRepository {
  pingDatabase(): Promise<boolean>;
}

export const healthRepository: HealthRepository = {
  async pingDatabase(): Promise<boolean> {
    return checkDatabaseConnection();
  },
};
