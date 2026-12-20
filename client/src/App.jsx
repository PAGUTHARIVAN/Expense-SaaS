import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { fetchCurrentUser } from "./features/auth/authSlice.js";
import LoginPage from "./features/auth/LoginPage.jsx";
import RegisterPage from "./features/auth/RegisterPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AppLayout from "./components/AppLayout.jsx";
import MembersPage from "./features/workspaces/MembersPage.jsx";
import { getDocId } from "./features/workspaces/workspaceSlice.js";

const DashboardPlaceholder = () => {
  const { items, activeWorkspaceId } = useSelector((state) => state.workspaces);
  const activeWorkspace = items.find((w) => getDocId(w) === activeWorkspaceId);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">
        {activeWorkspace ? activeWorkspace.name : "No workspace selected"}
      </h1>

      <p className="mt-2 text-sm text-slate-600">
        {activeWorkspace
          ? "Slice 2 ready! Monthly analytics cards and charts will go here in Slice 4."
          : "Create your first workspace in the sidebar or on the Members & Settings page."}
      </p>
      {!activeWorkspace && (
        <Link
          to="/members"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Go to Members &amp; Settings
        </Link>
      )}
    </div>
  );
};

const ComingSoon = ({ title, slice }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">Coming right up in {slice}.</p>
    </div>
  );
};

function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token, user]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPlaceholder />} />
          <Route
            path="/expenses"
            element={<ComingSoon title="Expenses" slice="Slice 3" />}
          />
          <Route
            path="/budgets"
            element={<ComingSoon title="Budgets" slice="Slice 3" />}
          />
          <Route path="/members" element={<MembersPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
