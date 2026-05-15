# Demo Walkthrough

Walkthrough for demonstrating the React + ShadCN Operations UI in both Live and Mock modes.

---

# Overview

This project rebuilds the PH-EE Operations UI using a modern React-based architecture focused on:

- Configuration-driven RBAC
- Workflow visibility
- Modular frontend architecture
- Enterprise-scale state management
- Real-time operational monitoring
- Kubernetes deployment compatibility

The application supports both live infrastructure demos and fully offline mock-mode demos.

---

# Demo Modes

| Mode | Purpose |
|---|---|
| Live Mode | Full integration demo against a real PH-EE / Gazelle cluster |
| Mock Mode | Offline demo using local fixtures and simulated APIs |

The same UI operates in both modes.

---

# Core Architecture

The frontend communicates through three Vite proxy layers:

| Proxy Route | Backend Service |
|---|---|
| `/_proxy/ops` | Operations App |
| `/_proxy/bulk` | Bulk Processor |
| `/_proxy/operate` | Camunda Operate |

This architecture provides:

- Same-origin API communication
- CORS avoidance
- Secure session-cookie handling
- Tenant-aware request injection
- Environment-independent frontend behavior

All requests pass through centralized Axios interceptors which inject tenant headers and authentication metadata.

---

# Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend framework |
| TypeScript | Type-safe application development |
| Vite | Development server and proxy layer |
| ShadCN UI | UI component system |
| TanStack Query | Server-state management |
| TanStack Table | High-performance data tables |
| Zustand | Global state management |
| Axios | API communication |
| Keycloak | Authentication and RBAC |
| Camunda Operate | Workflow monitoring |
| Kubernetes | Infrastructure orchestration |
| Zeebe | Workflow execution engine |

---

# Live Mode Setup

The following infrastructure components must be running:

- Vite development server
- Keycloak authentication server
- Kubernetes cluster
- PH-EE backend services
- Active Kubernetes port-forwards

---

# Kubernetes Port Forwards

```bash
kubectl port-forward -n paymenthub svc/ph-ee-operations-app 9090:80

kubectl port-forward -n paymenthub svc/ph-ee-bulk-processor 9091:8443

kubectl port-forward -n paymenthub svc/phee-operate 9092:80

kubectl port-forward -n paymenthub svc/ph-ee-operations-web 9093:4200
```

---

# Demo Personas

| Username | Password | Role |
|---|---|---|
| `admin` | `admin` | Full system access |
| `gov` | `gov` | Government entity user |
| `dfsp` | `dfsp` | Financial institution user |

---

# Authentication Flow

Authentication is handled through Keycloak using JWT-based role management.

Core authentication features:

- Role hydration from JWT claims
- Zustand-based auth store
- Session persistence
- Tenant-aware API requests
- Route-level access protection
- Component-level authorization

Core RBAC primitives:

| Component | Purpose |
|---|---|
| `ProtectedRoute` | Route-level access protection |
| `RoleGate` | Component-level RBAC |
| `ModuleRegistry` | Centralized module registration |

---

# Demo Flow

---

# 1. Authentication

Sign in using one of the seeded demo users.

The login flow demonstrates:

- Keycloak authentication
- JWT role extraction
- Zustand auth hydration
- Protected application routing
- Tenant-scoped requests

Expected result:
- Redirect to dashboard
- Role-aware sidebar rendering
- Authenticated application state

---

# 2. Role-Based Access Control

Switch between:
- Admin
- Government user
- DFSP user

Observe the following dynamic behavior:

- Sidebar items change by role
- Restricted routes disappear
- Table columns adapt by user type
- Dataset filtering changes by tenant scope

The UI behavior is configuration-driven rather than hardcoded inside components.

---

# 3. Route Protection

Attempt direct navigation to protected routes:

```txt
/app/users
```

Expected behavior:
- Unauthorized users are redirected
- Protected components never render
- No permission leakage occurs

This demonstrates frontend route-level RBAC enforcement.

---

# 4. Batch Payments Drilldown

Navigation hierarchy:

```txt
Batches
 → Sub-batches
   → Transfers
     → Transfer Details
```

Demonstrated features:

- Route-driven navigation
- Reusable TanStack Table infrastructure
- Virtualized rendering
- Shared query architecture
- Proxy-routed backend communication

---

# 5. Workflow Monitor

The Workflow Monitor integrates directly with Camunda Operate APIs.

Features include:

- Process instance tracking
- Live polling updates
- Workflow state filtering
- Runtime variable inspection
- Incident visibility
- BPMN lifecycle monitoring

All Operate communication flows through the Vite proxy layer.

---

# 6. Service Health Dashboard

The Service Health dashboard provides operational visibility for platform services.

Capabilities:

- Service health polling
- Infrastructure monitoring
- Tier-based grouping
- Aggregated platform status
- Actuator endpoint integration

Displayed categories:

- Application services
- Workflow services
- Infrastructure services

---

# 7. CSV Upload Pipeline

The CSV upload flow demonstrates end-to-end orchestration across multiple services.

Pipeline:

```txt
CSV Upload
 → Signature Generation
   → Bulk Processor Submission
     → MinIO Storage
       → Zeebe Workflow Creation
         → Operate Workflow Tracking
```

The upload process demonstrates:

- Multi-service coordination
- Workflow instantiation
- Real-time monitoring updates
- Tenant-aware processing
- Batch orchestration

---

# 8. Dashboard Reporting

The dashboard provides reporting and analytics using shared query data.

Current visualizations:

- Batch statistics
- Success/failure analytics
- Recharts visualizations
- Operational summaries

The reporting layer reuses TanStack Query cache data to avoid redundant network requests.

---

# Additional Modules

| Module | Purpose |
|---|---|
| Approval Queue | Maker-checker workflow approvals |
| Account Management | Beneficiary management |
| Vouchers | Voucher processing workflows |
| User Management | Keycloak user administration |
| Audit Trails | System activity visibility |
| G2P Configuration | Programme and tenant configuration |

---

# Mock Mode

Mock mode allows the application to operate without a Kubernetes cluster.

## Configuration

`.env.local`

```bash
VITE_AUTH_ENABLED=false
VITE_OAUTH_ENABLED=false
```

---

## Mock Features

Mock mode includes:

- Persona-based login
- In-memory fixtures
- Simulated APIs
- Offline operation
- Synthetic workflow data
- Simulated service health responses

Primary fixture source:

```txt
shared/lib/fixtures.ts
```

---

# Deployment

The application supports Kubernetes-based production deployment.

Deployment capabilities:

- Runtime environment injection
- Helm-based deployment
- Nginx proxy replacement for Vite proxies
- Shared PH-EE deployment compatibility
- Dist-based static deployment

Build command:

```bash
./build-for-k8s.sh
```

---

# Current Limitations

The following areas are planned for future improvement:

- Playwright E2E test suite
- Full `DynamicForm` adoption
- Web Worker-based CSV parsing
- Dedicated P2G route support
- Expanded workflow seeding utilities

---

# Quick Reference

| Action | Command |
|---|---|
| Open Application | `http://127.0.0.1:5174` |
| Keycloak Admin Console | `http://localhost:8088/admin/` |
| Restart Vite | `pkill -f 'vite --port'` |
| Recover Port Forwards | Re-run Kubernetes port-forward commands |

---

# Key Architectural Highlights

- Configuration-driven RBAC architecture
- Modular frontend composition
- Same-origin proxy-based API communication
- Enterprise-scale workflow visibility
- Kubernetes-compatible deployment model
- Shared query caching and state synchronization
- Multi-tenant operational workflows
- Real-time service monitoring
- Camunda workflow integration
- Modern React + TypeScript architecture