import { env } from "@/shared/lib/env"

export type ServiceGroup = "Application" | "Workflow" | "Infrastructure"

export interface ServiceDefinition {
  id: string
  name: string
  description: string
  group: ServiceGroup
  url: string
}

// PH-EE services that expose Spring Boot actuator endpoints.
// Derived from VITE_GAZELLE_DOMAIN (default "mifos.gazelle.test") so the same
// registry works against any Gazelle deployment.
export function buildServiceRegistry(): ServiceDefinition[] {
  const d = env.backend.gazelleDomain
  return [
    {
      id: "ops-backend",
      name: "Operations Backend",
      description: "Batches, transfers, audits — REST surface for the portal",
      group: "Application",
      url: `https://ops-bk.${d}/actuator/health`,
    },
    {
      id: "bulk-processor",
      name: "Bulk Processor",
      description: "Accepts /batchtransactions, orchestrates batch payouts",
      group: "Application",
      url: `https://bulk-processor.${d}/actuator/health`,
    },
    {
      id: "channel-connector",
      name: "Channel Connector",
      description: "DFSP integration entry point (FSPIOP)",
      group: "Application",
      url: `https://channel.${d}/actuator/health`,
    },
    {
      id: "zeebe-ops",
      name: "Zeebe Ops",
      description: "PH-EE workflow control plane (BPMN deploy, signals)",
      group: "Workflow",
      url: `https://zeebeops.${d}/actuator/health`,
    },
    {
      id: "zeebe-operate",
      name: "Camunda Operate",
      description: "Workflow visibility backend (process instances)",
      group: "Workflow",
      url: env.backend.operate
        ? `${env.backend.operate.replace(/\/$/, "")}/actuator/health`
        : `https://zeebe-operate.${d}/actuator/health`,
    },
  ]
}
