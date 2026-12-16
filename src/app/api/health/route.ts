import { handleRoute, jsonResponse } from "@/lib/http";
import { healthService } from "@/services/health.service";

export const dynamic = "force-dynamic";

export const GET = handleRoute(async () => {
  const result = await healthService.check();
  const statusCode = result.status === "ok" ? 200 : 503;
  return jsonResponse(result, statusCode);
});
