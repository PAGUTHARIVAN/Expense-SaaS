import { useEffect, lazy, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Route, Routes } from "react-router-dom";
import { fetchCurrentUser } from "./features/auth/authSlice.js";
import LoginPage from "./features/auth/LoginPage.jsx";
import RegisterPage from "./features/auth/RegisterPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AppLayout from "./components/AppLayout.jsx";

const DashboardPage = lazy(
  () => import("./features/analytics/DashboardPage.jsx"),
);
const ExpensesPage = lazy(() => import("./features/expenses/ExpensesPage.jsx"));
const BudgetsPage = lazy(() => import("./features/budgets/BudgetsPage.jsx"));
const MembersPage = lazy(() => import("./features/workspaces/MembersPage.jsx"));
//import MembersPage from "./features/workspaces/MembersPage.jsx";
//import ExpensesPage from "./features/expenses/ExpensesPage.jsx";
//import BudgetsPage from "./features/budgets/BudgetsPage.jsx";
//import DashboardPage from "./features/analytics/DashboardPage.jsx";

function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  const mode = useSelector((state) => state.theme.mode);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    localStorage.setItem("theme", mode);
  }, [mode]);

  useEffect(() => {
    if (token && !user) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token, user]);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
          Loading...
        </div>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/members" element={<MembersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
