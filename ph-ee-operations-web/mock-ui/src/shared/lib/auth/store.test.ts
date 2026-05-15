import { describe, it, expect, beforeEach, vi } from "vitest"
import { useAuthStore } from "./store"

vi.mock("@/shared/lib/env", () => ({
  env: {
    oauth: { enabled: true },
    tenant: { default: "greenbank" },
  },
}))

function reset() {
  useAuthStore.setState({
    accessToken: null,
    refreshToken: null,
    expiresAt: null,
    user: null,
    roles: [],
    hydrated: true,
    tenant: "greenbank",
  })
}

describe("auth store", () => {
  beforeEach(reset)

  it("is unauthenticated initially", () => {
    expect(useAuthStore.getState().isAuthenticated()).toBe(false)
  })

  it("setSession populates token, user, roles, expiry", () => {
    const now = Date.now()
    useAuthStore.getState().setSession(
      {
        access_token: "AT",
        refresh_token: "RT",
        token_type: "Bearer",
        expires_in: 60,
        issuedAt: now,
      },
      { username: "demo" },
      ["Admin Maker"]
    )
    const s = useAuthStore.getState()
    expect(s.accessToken).toBe("AT")
    expect(s.refreshToken).toBe("RT")
    expect(s.user?.username).toBe("demo")
    expect(s.roles).toEqual(["Admin Maker"])
    expect(s.isAuthenticated()).toBe(true)
  })

  it("isAuthenticated returns false when token is expired", () => {
    useAuthStore.setState({
      accessToken: "AT",
      expiresAt: Date.now() - 1_000,
    })
    expect(useAuthStore.getState().isAuthenticated()).toBe(false)
  })

  it("hasAnyRole matches a subset", () => {
    useAuthStore.setState({ roles: ["Admin Checker", "DFSP_USER"] })
    expect(useAuthStore.getState().hasAnyRole(["Admin Maker", "Admin Checker"])).toBe(true)
    expect(useAuthStore.getState().hasAnyRole(["Admin Maker"])).toBe(false)
  })

  it("clear wipes session but preserves tenant", () => {
    useAuthStore.setState({
      accessToken: "AT",
      refreshToken: "RT",
      user: { username: "demo" },
      roles: ["Admin Maker"],
      tenant: "rhinebank",
    })
    useAuthStore.getState().clear()
    const s = useAuthStore.getState()
    expect(s.accessToken).toBeNull()
    expect(s.user).toBeNull()
    expect(s.roles).toEqual([])
    expect(s.tenant).toBe("rhinebank")
  })
})
