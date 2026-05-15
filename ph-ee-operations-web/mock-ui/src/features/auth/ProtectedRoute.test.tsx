import { describe, it, expect, beforeEach, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { ProtectedRoute } from "./ProtectedRoute"
import { useAuthStore } from "@/shared/lib/auth/store"

// Force oauth-enabled paths so we exercise the actual gate, not the dev bypass.
vi.mock("@/shared/lib/env", () => ({
  env: {
    oauth: { enabled: true },
    tenant: { default: "greenbank" },
  },
}))

function setSession(opts: { authed: boolean; roles?: string[] }) {
  const now = Date.now()
  useAuthStore.setState({
    accessToken: opts.authed ? "fake-token" : null,
    refreshToken: opts.authed ? "fake-refresh" : null,
    expiresAt: opts.authed ? now + 60_000 : null,
    user: opts.authed ? { username: "demo" } : null,
    roles: opts.roles ?? [],
    hydrated: true,
  })
}

function renderAt(initialPath: string, element: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>LOGIN</div>} />
        <Route path="/app/dashboard" element={<div>DASHBOARD</div>} />
        <Route path="/app/users" element={element} />
      </Routes>
    </MemoryRouter>
  )
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    useAuthStore.setState({
      accessToken: null,
      refreshToken: null,
      expiresAt: null,
      user: null,
      roles: [],
      hydrated: true,
    })
  })

  it("redirects to /login when unauthenticated", () => {
    setSession({ authed: false })
    renderAt("/app/users", <ProtectedRoute><div>USERS</div></ProtectedRoute>)
    expect(screen.getByText("LOGIN")).toBeInTheDocument()
    expect(screen.queryByText("USERS")).not.toBeInTheDocument()
  })

  it("renders children when authenticated and no role restriction", () => {
    setSession({ authed: true, roles: ["DFSP_USER"] })
    renderAt("/app/users", <ProtectedRoute><div>USERS</div></ProtectedRoute>)
    expect(screen.getByText("USERS")).toBeInTheDocument()
  })

  it("redirects to /app/dashboard when role check fails", () => {
    setSession({ authed: true, roles: ["DFSP_USER"] })
    renderAt(
      "/app/users",
      <ProtectedRoute roles={["Admin Maker"]}><div>USERS</div></ProtectedRoute>
    )
    expect(screen.getByText("DASHBOARD")).toBeInTheDocument()
    expect(screen.queryByText("USERS")).not.toBeInTheDocument()
  })

  it("renders children when at least one required role matches", () => {
    setSession({ authed: true, roles: ["Admin Checker", "DFSP_USER"] })
    renderAt(
      "/app/users",
      <ProtectedRoute roles={["Admin Maker", "Admin Checker"]}><div>USERS</div></ProtectedRoute>
    )
    expect(screen.getByText("USERS")).toBeInTheDocument()
  })

  it("shows hydration spinner before sessionStorage rehydrates", () => {
    setSession({ authed: false })
    useAuthStore.setState({ hydrated: false })
    const { container } = renderAt("/app/users", <ProtectedRoute><div>USERS</div></ProtectedRoute>)
    // Spinner div has animate-spin; no LOGIN or USERS yet.
    expect(screen.queryByText("LOGIN")).not.toBeInTheDocument()
    expect(screen.queryByText("USERS")).not.toBeInTheDocument()
    expect(container.querySelector(".animate-spin")).toBeTruthy()
  })
})
