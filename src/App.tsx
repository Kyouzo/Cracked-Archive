import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import { RequireAdmin } from "@/components/require-admin";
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

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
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
          <Toaster
            theme="dark"
            position="bottom-right"
            gap={8}
            toastOptions={{
              style: {
                background: "#16161b",
                border: "1px solid #2a2a31",
                color: "#f4f4f5",
                borderRadius: "10px",
                fontSize: "13px",
              },
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
