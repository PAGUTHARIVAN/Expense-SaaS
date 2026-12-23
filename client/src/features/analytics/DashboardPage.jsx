import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createWorkspace, getDocId } from "../workspaces/workspaceSlice.js";
import {
  clearAnalyticsError,
  fetchMonthlyAnalytics,
} from "./analyticsSlice.js";

const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const getCurrentUtcMonth = () => String(new Date().getUTCMonth() + 1);
const getCurrentUtcYear = () => String(new Date().getUTCFullYear());

const capitalize = (text = "") =>
  text ? text.charAt(0).toUpperCase() + text.slice(1) : "";

const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  const formatted = Math.abs(num).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
};

function WorkspaceDashboard({
  activeId,
  activeWorkspace,
  data,
  error,
  loading,
  isDark,
}) {
  const dispatch = useDispatch();
  const [month, setMonth] = useState(getCurrentUtcMonth);
  const [year, setYear] = useState(getCurrentUtcYear);

  useEffect(() => {
    const monthNum = Number(month);
    const yearNum = Number(year);

    if (
      Number.isInteger(monthNum) &&
      monthNum >= 1 &&
      monthNum <= 12 &&
      Number.isInteger(yearNum) &&
      yearNum >= 2000
    ) {
      dispatch(
        fetchMonthlyAnalytics({
          workspaceId: activeId,
          month: monthNum,
          year: yearNum,
        }),
      );
    }
  }, [dispatch, activeId, month, year]);

  useEffect(() => {
    return () => {
      dispatch(clearAnalyticsError());
    };
  }, [dispatch]);

  const handleResetToCurrentMonth = () => {
    setMonth(getCurrentUtcMonth());
    setYear(getCurrentUtcYear());
  };

  const summary = data?.summary;
  const byCategory = data?.byCategory || [];
  const chartData = byCategory.map((item) => ({
    ...item,
    budgetLimit: item.limit ?? 0,
  }));
  const overBudgetCategories = byCategory.filter((item) => item.isOverBudget);

  const selectedMonthLabel =
    MONTHS.find((m) => m.value === month)?.label || month;
  const isCurrentUtcPeriod =
    month === getCurrentUtcMonth() && year === getCurrentUtcYear();

  return (
    <div className="space-y-6">
      {/* Header & Period Picker */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monthly overview for{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {activeWorkspace.name}
            </span>{" "}
            · {selectedMonthLabel} {year}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Month
            </label>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Year
            </label>
            <input
              type="number"
              min="2000"
              max="2100"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {!isCurrentUtcPeriod && (
            <button
              type="button"
              onClick={handleResetToCurrentMonth}
              className="cursor-pointer rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              This month
            </button>
          )}
        </div>
      </div>

      {/* Error & Over-Budget Banners */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {!loading && overBudgetCategories.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <span className="font-semibold">Over budget alert:</span>{" "}
          {overBudgetCategories.map((c) => capitalize(c.category)).join(", ")}{" "}
          exceeded the monthly limit.
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading monthly analytics...
        </div>
      ) : !summary ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Select a valid month and year (2000 or later) to view analytics.
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Total Spent
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {formatCurrency(summary.totalSpent)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {summary.expenseCount}{" "}
                {summary.expenseCount === 1 ? "expense" : "expenses"} logged
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Total Budget
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {summary.totalBudget > 0
                  ? formatCurrency(summary.totalBudget)
                  : "Not set"}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Across configured categories
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Remaining
              </p>
              <p
                className={`mt-2 text-2xl font-bold ${
                  summary.remaining === null
                    ? "text-slate-400 dark:text-slate-500"
                    : summary.remaining < 0
                      ? "text-red-600 dark:text-red-400"
                      : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {summary.remaining === null
                  ? "No budget"
                  : formatCurrency(summary.remaining)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {summary.remaining === null
                  ? "Add budgets to track balance"
                  : summary.remaining < 0
                    ? "Exceeded total monthly budget"
                    : "Available for this month"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Budget Utilization
              </p>
              <p
                className={`mt-2 text-2xl font-bold ${
                  summary.utilizationPercent === null
                    ? "text-slate-400 dark:text-slate-500"
                    : summary.utilizationPercent > 100
                      ? "text-red-600 dark:text-red-400"
                      : summary.utilizationPercent >= 80
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-blue-600 dark:text-blue-400"
                }`}
              >
                {summary.utilizationPercent === null
                  ? "—"
                  : `${summary.utilizationPercent}%`}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {summary.utilizationPercent === null
                  ? "No active limits yet"
                  : "Of monthly workspace budget"}
              </p>
            </div>
          </div>

          {/* Recharts Grouped Bar Chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Spent vs. Budget by Category
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compare actual expenses against configured monthly limits.
                </p>
              </div>
              <div className="flex gap-3 text-xs font-semibold">
                <Link
                  to="/expenses"
                  className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Manage expenses →
                </Link>
                <Link
                  to="/budgets"
                  className="text-slate-600 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Manage budgets →
                </Link>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 16, left: 4, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#334155" : "#e2e8f0"}
                  />
                  <XAxis
                    dataKey="category"
                    tickFormatter={capitalize}
                    tick={{
                      fill: isDark ? "#94a3b8" : "#475569",
                      fontSize: 12,
                    }}
                    axisLine={{ stroke: isDark ? "#334155" : "#cbd5e1" }}
                    tickLine={{ stroke: isDark ? "#334155" : "#cbd5e1" }}
                  />
                  <YAxis
                    tickFormatter={(val) => `₹${val}`}
                    tick={{
                      fill: isDark ? "#94a3b8" : "#475569",
                      fontSize: 12,
                    }}
                    axisLine={{ stroke: isDark ? "#334155" : "#cbd5e1" }}
                    tickLine={{ stroke: isDark ? "#334155" : "#cbd5e1" }}
                  />
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    labelFormatter={capitalize}
                    cursor={{
                      fill: isDark
                        ? "rgba(148, 163, 184, 0.08)"
                        : "rgba(148, 163, 184, 0.15)",
                    }}
                    contentStyle={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      borderColor: isDark ? "#334155" : "#e2e8f0",
                      borderRadius: "0.75rem",
                      color: isDark ? "#f1f5f9" : "#0f172a",
                    }}
                    itemStyle={{ color: isDark ? "#e2e8f0" : "#1e293b" }}
                    labelStyle={{
                      color: isDark ? "#f8fafc" : "#0f172a",
                      fontWeight: 600,
                    }}
                  />
                  <Legend
                    wrapperStyle={{
                      color: isDark ? "#cbd5e1" : "#475569",
                      fontSize: "13px",
                    }}
                  />
                  <Bar
                    dataKey="spent"
                    name="Spent"
                    fill={isDark ? "#3b82f6" : "#2563eb"}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="budgetLimit"
                    name="Budget"
                    fill={isDark ? "#475569" : "#cbd5e1"}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Per-Category Budget Health Progress Bars */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Category Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Detailed spending health across all five categories.
            </p>

            <div className="mt-5 space-y-5">
              {byCategory.map((item) => {
                const hasBudget = item.limit !== null;
                const barWidth = hasBudget
                  ? Math.min(item.utilizationPercent ?? 0, 100)
                  : 0;
                const barColor = item.isOverBudget
                  ? "bg-red-500"
                  : (item.utilizationPercent ?? 0) >= 80
                    ? "bg-amber-500"
                    : "bg-blue-600 dark:bg-blue-500";

                return (
                  <div key={item.category}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 capitalize dark:text-slate-100">
                          {item.category}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          ({item.count}{" "}
                          {item.count === 1 ? "expense" : "expenses"})
                        </span>
                        {item.isOverBudget && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300">
                            Over budget
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs sm:text-sm">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrency(item.spent)}
                        </span>
                        <span className="text-slate-400 dark:text-slate-600">
                          /
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {hasBudget ? formatCurrency(item.limit) : "No budget"}
                        </span>
                        {hasBudget && (
                          <span
                            className={`w-12 text-right text-xs font-semibold ${
                              item.isOverBudget
                                ? "text-red-600 dark:text-red-400"
                                : (item.utilizationPercent ?? 0) >= 80
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {item.utilizationPercent}%
                          </span>
                        )}
                      </div>
                    </div>

                    {hasBudget ? (
                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                        No monthly limit configured for {item.category}.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const dispatch = useDispatch();
  const {
    items: workspaces,
    activeWorkspaceId,
    loading: workspacesLoading,
    saving: workspaceSaving,
    error: workspaceError,
  } = useSelector((state) => state.workspaces);
  const {
    data,
    loading: analyticsLoading,
    error,
  } = useSelector((state) => state.analytics);
  const isDark = useSelector((state) => state.theme.mode === "dark");

  const [firstWorkspaceName, setFirstWorkspaceName] = useState("");

  const activeWorkspace = workspaces.find(
    (w) => getDocId(w) === activeWorkspaceId,
  );
  const activeId = getDocId(activeWorkspace);

  const handleCreateFirst = async (e) => {
    e.preventDefault();
    const name = firstWorkspaceName.trim();
    if (!name) return;
    try {
      await dispatch(createWorkspace({ name })).unwrap();
      setFirstWorkspaceName("");
    } catch {
      // Error is stored in Redux state.workspaces.error
    }
  };

  if (workspacesLoading) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Loading workspace...
      </p>
    );
  }

  if (!activeWorkspace) {
    return (
      <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Create your first workspace
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Workspaces keep expenses, budgets, and team roles separated.
        </p>

        {workspaceError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {workspaceError}
          </div>
        )}

        <form onSubmit={handleCreateFirst} className="mt-5 flex gap-2">
          <input
            type="text"
            value={firstWorkspaceName}
            onChange={(e) => setFirstWorkspaceName(e.target.value)}
            placeholder="e.g. Acme Engineering"
            required
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
          />
          <button
            type="submit"
            disabled={workspaceSaving}
            className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Create
          </button>
        </form>
      </div>
    );
  }

  return (
    <WorkspaceDashboard
      key={activeId}
      activeId={activeId}
      activeWorkspace={activeWorkspace}
      data={data}
      error={error}
      loading={analyticsLoading}
      isDark={isDark}
    />
  );
}
