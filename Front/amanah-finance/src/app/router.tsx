import { lazy, Suspense } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";

import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoute from "../components/common/ProtectedRoute";
import { useAuth } from "../context/AuthContext";

// Lazy-loaded pages
const LoginPage = lazy(() => import("../pages/Login/LoginPage"));
const DashboardRoute = lazy(() => import("../pages/Dashboard/DashboardRoute"));
const MembersRoute = lazy(() => import("../pages/Members/MembersRoute"));
const MemberDetailsRoute = lazy(
  () => import("../pages/Members/MemberDetailsRoute"),
);
const PaymentsRoute = lazy(() => import("../pages/Payments/PaymentsRoute"));
const AccountsRoute = lazy(() => import("../pages/Accounts/AccountsRoute"));
const ExpensesRoute = lazy(() => import("../pages/Transactions/ExpensesRoute"));
const RevenuesRoute = lazy(() => import("../pages/Transactions/RevenuesRoute"));
// const ReportsPage = lazy(() => import("../pages/Reports/ReportsPage"));
const AuditLogsPage = lazy(() => import("../pages/AuditLogs/AuditLogsPage"));
const AddMemberPage = lazy(() => import("../pages/AddMember/AddMemberPage"));
const AdminModulePage = lazy(() => import("../pages/Admin/AdminModulePage"));
function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600" />
    </div>
  );
}

function LazyPage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}


function DevOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  return user?.isDev ? <>{children}</> : <Navigate to="/dashboard" replace />;
}

function LoginEntry() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;

  return isAuthenticated ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <LazyPage>
      <LoginPage />
    </LazyPage>
  );
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginEntry />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <DashboardLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: "dashboard",
            element: (
              <LazyPage>
                <DashboardRoute />
              </LazyPage>
            ),
          },
          {
            path: "members",
            element: (
              <LazyPage>
                <MembersRoute />
              </LazyPage>
            ),
          },
          {
            path: "members/:memberId",
            element: (
              <LazyPage>
                <MemberDetailsRoute />
              </LazyPage>
            ),
          },
          {
            path: "accounts",
            element: (
              <LazyPage>
                <AccountsRoute />
              </LazyPage>
            ),
          },
          {
            path: "expenses",
            element: (
              <LazyPage>
                <ExpensesRoute />
              </LazyPage>
            ),
          },
          {
            path: "revenues",
            element: (
              <LazyPage>
                <RevenuesRoute />
              </LazyPage>
            ),
          },
          {
            path: "payments",
            element: (
              <LazyPage>
                <PaymentsRoute />
              </LazyPage>
            ),
          },
          {
            path: "admin/organizations",
            element: (
              <DevOnlyRoute>
                <LazyPage><AdminModulePage view="organizations" /></LazyPage>
              </DevOnlyRoute>
            ),
          },
          {
            path: "admin/organizations/:organizationId",
            element: (
              <DevOnlyRoute>
                <LazyPage><AdminModulePage view="organization" /></LazyPage>
              </DevOnlyRoute>
            ),
          },
          {
            path: "admin/users/:userId",
            element: (
              <DevOnlyRoute>
                <LazyPage><AdminModulePage view="user" /></LazyPage>
              </DevOnlyRoute>
            ),
          },
          {
            path: "audit-logs",
            element: (
              <DevOnlyRoute>
                <LazyPage>
                  <AuditLogsPage />
                </LazyPage>
              </DevOnlyRoute>
            ),
          },
           {
            path: "add-member",
            element: (
              <LazyPage>
                <AddMemberPage />
              </LazyPage>
            ),
          },
          {
            path: "settings",
            element: (
              <section className="page-heading">
                <div>
                  <div className="eyebrow">أدوات النظام</div>
                  <h1>الإعدادات</h1>
                  <p>إعدادات النظام والحساب.</p>
                </div>
              </section>
            ),
          },
          {
            path: "*",
            element: <Navigate to="/dashboard" replace />,
          },
        ],
      },
    ],
  },
]);
