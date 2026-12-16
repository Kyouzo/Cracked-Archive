import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { RequireAdmin } from "@/components/require-admin";
import { SmoothScroll } from "@/components/smooth-scroll";
import { PageLoader } from "@/components/states";
import { AdminLayout } from "@/layouts/admin-layout";
import { SiteLayout } from "@/layouts/site-layout";
import { AuthProvider } from "@/lib/auth";
import { BrowsePage } from "@/pages/browse-page";
import { DownloadDetailPage } from "@/pages/download-detail-page";
import { HomePage } from "@/pages/home-page";
import { LoginPage } from "@/pages/login-page";
import { NotFoundPage } from "@/pages/not-found-page";

const AdminDashboardPage = lazy(() =>
  import("@/pages/admin/dashboard-page").then((module) => ({
    default: module.AdminDashboardPage,
  })),
);
const AdminDownloadsPage = lazy(() =>
  import("@/pages/admin/downloads-page").then((module) => ({
    default: module.AdminDownloadsPage,
  })),
);
const DownloadEditorPage = lazy(() =>
  import("@/pages/admin/download-editor-page").then((module) => ({
    default: module.DownloadEditorPage,
  })),
);
const AdminCategoriesPage = lazy(() =>
  import("@/pages/admin/categories-page").then((module) => ({
    default: module.AdminCategoriesPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <SmoothScroll>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route index element={<HomePage />} />
                <Route path="browse" element={<BrowsePage />} />
                <Route path="downloads/:slug" element={<DownloadDetailPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route
                path="admin"
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route
                  index
                  element={
                    <Suspense fallback={<PageLoader label="Loading dashboard" />}>
                      <AdminDashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="downloads"
                  element={
                    <Suspense fallback={<PageLoader label="Loading releases" />}>
                      <AdminDownloadsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="downloads/new"
                  element={
                    <Suspense fallback={<PageLoader label="Loading editor" />}>
                      <DownloadEditorPage />
                    </Suspense>
                  }
                />
                <Route
                  path="downloads/:id"
                  element={
                    <Suspense fallback={<PageLoader label="Loading editor" />}>
                      <DownloadEditorPage />
                    </Suspense>
                  }
                />
                <Route
                  path="categories"
                  element={
                    <Suspense fallback={<PageLoader label="Loading categories" />}>
                      <AdminCategoriesPage />
                    </Suspense>
                  }
                />
              </Route>
            </Routes>
          </SmoothScroll>
          <Toaster
            theme="dark"
            position="bottom-right"
            gap={8}
            toastOptions={{
              style: {
                background: "#18181b",
                border: "1px solid #3b3b43",
                color: "#f2efe8",
                borderRadius: "4px",
                fontSize: "13px",
              },
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
