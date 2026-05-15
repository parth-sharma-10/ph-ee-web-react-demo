import { Suspense } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { QueryClientProvider } from "@tanstack/react-query"
import { queryClient } from "@/shared/lib/queryClient"
import { AppShell } from "@/components/AppShell"
import { ProtectedRoute } from "@/features/auth/ProtectedRoute"
import { LoginPage } from "@/features/auth/LoginPage"
import { APP_MODULES } from "@/app/modules"

function PageFallback() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />

            {APP_MODULES.filter((m) => m.enabled).map((m) => {
              const page = (
                <Suspense fallback={<PageFallback />}>
                  <m.Component />
                </Suspense>
              )
              const element = m.routeRoles && m.routeRoles.length > 0
                ? <ProtectedRoute roles={m.routeRoles}>{page}</ProtectedRoute>
                : page
              return <Route key={m.id} path={m.path} element={element} />
            })}
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
