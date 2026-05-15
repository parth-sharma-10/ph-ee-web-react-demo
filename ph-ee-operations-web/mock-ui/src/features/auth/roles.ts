// Demo role taxonomy (single source of truth).
//
// Two naming systems are supported in parallel:
//   • Keycloak realm roles seeded by the local demo realm (admin, gov_user,
//     dfsp_user) — what live mode emits when a real user logs in.
//   • Legacy PH-EE / Angular role names baked into LoginPage's offline demo
//     personas (Admin Maker, ROLE_ADMIN, DFSP_USER, ...) — what mock mode emits.
//
// Each constant lists every name that should grant the given capability, so
// the same RBAC guards work in both modes without per-file branching.

export const ROLES = {
  ADMIN: "admin",
  GOV:   "gov_user",
  DFSP:  "dfsp_user",
} as const

export const ADMIN_ROLES = [
  ROLES.ADMIN,
  "Admin Maker", "Admin Checker", "ROLE_ADMIN",
] as string[]

export const GOV_ROLES = [
  ROLES.GOV, ROLES.ADMIN,
  "GOV_USER",
] as string[]

export const DFSP_ROLES = [
  ROLES.DFSP,
  "DFSP_USER", "FSP_USER", "DFSP",
] as string[]

// "Maker" capability — can perform create / submit actions.
export const MAKER_ROLES = [
  ROLES.ADMIN,
  "Admin Maker", "ROLE_ADMIN_MAKER",
] as string[]
