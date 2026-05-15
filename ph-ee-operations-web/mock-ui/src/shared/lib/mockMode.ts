import { env } from "@/shared/lib/env"

/**
 * Mock mode is active when either auth or oauth is disabled in env.
 * In this mode, API hooks fall back to seeded mock data so the prototype
 * is fully demonstrable without a live Mifos Gazelle deployment.
 */
export function isMockMode(): boolean {
  return !env.oauth.enabled || !env.auth.enabled
}
