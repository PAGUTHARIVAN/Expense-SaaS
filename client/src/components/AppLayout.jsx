import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, Outlet } from "react-router-dom";
import { logout } from "../features/auth/authSlice.js";
import { toggleTheme } from "../features/theme/themeSlice.js";
import {
  createWorkspace,
  fetchWorkspaces,
  getDocId,
  setActiveWorkspace,
} from "../features/workspaces/workspaceSlice.js";

const navLinks = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/expenses", label: "Expenses" },
  { to: "/budgets", label: "Budgets" },
  { to: "/members", label: "Members & Settings" },
];

const AppLayout = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items, activeWorkspaceId, loading, saving } = useSelector(
    (state) => state.workspaces,
  );

  const mode = useSelector((state) => state.theme.mode);
  const isDark = mode === "dark";

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    dispatch(fetchWorkspaces());
  }, [dispatch]);

  const activeWorkspace = items.find((w) => getDocId(w) === activeWorkspaceId);
  const currentUserId = String(user?.id || user?._id || "");
  const myMember = activeWorkspace?.members?.find((m) => {
    const memberId =
      typeof m.user === "object" ? getDocId(m.user) : String(m.user || "");
    return memberId === currentUserId;
  });

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newName.trim()) {
      return;
    }
    try {
      await dispatch(createWorkspace({ name: newName.trim() })).unwrap();
      setNewName("");
      setShowCreate(false);
    } catch {
      // Error is stored in Redux state.workspaces.error
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 md:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full flex-col border-b border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900 md:w-64 md:border-r md:border-b-0">
        {/* Brand + Theme Toggle */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/saas.svg"
              alt="Expense SaaS logo"
              className="h-9 w-9 shrink-0 rounded-lg shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Expense SaaS
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Multi-tenant tracker
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dispatch(toggleTheme())}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700"
          >
            {isDark ? (
              /*Sun icon*/
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              /*Moon icon*/
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Workspace
            </span>
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="cursor-pointer text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              {showCreate ? "Cancel" : "+ New"}
            </button>
          </div>

          {loading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Loading workspaces...
            </p>
          ) : items.length > 0 ? (
            <select
              value={activeWorkspaceId || ""}
              onChange={(e) => dispatch(setActiveWorkspace(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {items.map((ws) => (
                <option key={getDocId(ws)} value={getDocId(ws)}>
                  {ws.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No workspaces yet
            </p>
          )}

          {showCreate && (
            <form onSubmit={handleCreateWorkspace} className="mt-3 flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Team name"
                required
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Add
              </button>
            </form>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {user?.name}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.email}
              </p>
            </div>
            {myMember && (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${myMember.role === "admin" ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}
              >
                {myMember.role}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => dispatch(logout())}
            className="w-full cursor-pointer rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
