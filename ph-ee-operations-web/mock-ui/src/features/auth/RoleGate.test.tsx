import { describe, it, expect, beforeEach, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { RoleGate, useHasRole, useHasAnyRole } from "./RoleGate"
import { useAuthStore } from "@/shared/lib/auth/store"

vi.mock("@/shared/lib/env", () => ({
  env: {
    oauth: { enabled: true },
    tenant: { default: "greenbank" },
  },
}))

function setRoles(roles: string[]) {
  useAuthStore.setState({ roles })
}

describe("RoleGate", () => {
  beforeEach(() => setRoles([]))

  it("hides children when anyOf is not satisfied", () => {
    setRoles(["DFSP_USER"])
    render(<RoleGate anyOf={["Admin Maker"]}>SECRET</RoleGate>)
    expect(screen.queryByText("SECRET")).not.toBeInTheDocument()
  })

  it("renders children when anyOf is satisfied", () => {
    setRoles(["DFSP_USER", "Admin Checker"])
    render(<RoleGate anyOf={["Admin Maker", "Admin Checker"]}>SECRET</RoleGate>)
    expect(screen.getByText("SECRET")).toBeInTheDocument()
  })

  it("denies allOf when only some roles match", () => {
    setRoles(["Admin Maker"])
    render(<RoleGate allOf={["Admin Maker", "Admin Checker"]}>SECRET</RoleGate>)
    expect(screen.queryByText("SECRET")).not.toBeInTheDocument()
  })

  it("permits allOf when every role matches", () => {
    setRoles(["Admin Maker", "Admin Checker"])
    render(<RoleGate allOf={["Admin Maker", "Admin Checker"]}>SECRET</RoleGate>)
    expect(screen.getByText("SECRET")).toBeInTheDocument()
  })

  it("renders fallback when access denied", () => {
    setRoles(["DFSP_USER"])
    render(
      <RoleGate anyOf={["Admin Maker"]} fallback={<span>NO ACCESS</span>}>
        SECRET
      </RoleGate>
    )
    expect(screen.getByText("NO ACCESS")).toBeInTheDocument()
    expect(screen.queryByText("SECRET")).not.toBeInTheDocument()
  })
})

// Quick verification that the hook helpers honor the same gate.
function HookConsumer({ role, anyOf }: { role?: string; anyOf?: string[] }) {
  const hasOne = role ? useHasRole(role) : false
  const hasAny = anyOf ? useHasAnyRole(anyOf) : false
  return <span>{hasOne || hasAny ? "ALLOW" : "DENY"}</span>
}

describe("useHasRole / useHasAnyRole", () => {
  it("returns false when role is not present", () => {
    setRoles(["DFSP_USER"])
    render(<HookConsumer role="Admin Maker" />)
    expect(screen.getByText("DENY")).toBeInTheDocument()
  })

  it("returns true when any matching role is present", () => {
    setRoles(["Admin Checker"])
    render(<HookConsumer anyOf={["Admin Maker", "Admin Checker"]} />)
    expect(screen.getByText("ALLOW")).toBeInTheDocument()
  })
})
