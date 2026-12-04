import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import Auth from "@/components/Auth";
import AppShell from "@/layouts/AppShell";

const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const AgentPage = lazy(() => import("@/pages/AgentPage"));
const CustomersPage = lazy(() => import("@/pages/CustomersPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
      <Loader2 className="size-5 animate-spin text-primary" />
    </div>
  );
}

function AuthenticatedApp() {
  const { session, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm">Loading your Khata...</p>
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  return (
    <AppShell
      userEmail={session.user.email ?? "Shop Owner"}
      onSignOut={signOut}
    >
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/agent" element={<AgentPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route
            path="/settings"
            element={
              <SettingsPage userEmail={session.user.email ?? "Shop Owner"} />
            }
          />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthenticatedApp />
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
