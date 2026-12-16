export const LOCAL_USER_ID = "local-user";

/**
 * Returns the server-side user identifier for the current request.
 * In v1 (local single-user mode) this is constant; Phase 8 auth will replace
 * this body with real session resolution without changing services.
 */
export function getCurrentUserId(): string {
  return LOCAL_USER_ID;
}
