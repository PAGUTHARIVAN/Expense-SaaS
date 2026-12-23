import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createWorkspace, getDocId } from "../workspaces/workspaceSlice.js";
import {
  clearBudgetError,
  createBudget,
  deleteBudget,
  fetchBudgets,
  updateBudget,
} from "./budgetSlice.js";

const CATEGORIES = ["food", "travel", "software", "utilities", "other"];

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

const getCurrentMonth = () => String(new Date().getMonth() + 1);
const getCurrentYear = () => String(new Date().getFullYear());

const formatPeriod = (monthNum, yearNum) => {
  const match = MONTHS.find((m) => Number(m.value) === Number(monthNum));
  return `${match ? match.label.slice(0, 3) : monthNum} ${yearNum}`;
};

function WorkspaceBudgets({
  activeWorkspace,
  activeId,
  user,
  budgets,
  loading,
  saving,
  error,
}) {
  const dispatch = useDispatch();

  // Period filters
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  // Create / Edit Form
  const [editingId, setEditingId] = useState(null);
  const [category, setCategory] = useState("food");
  const [limit, setLimit] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);
  const [year, setYear] = useState(getCurrentYear);
  const [successMessage, setSuccessMessage] = useState("");

  // Derived RBAC & totals
  const currentUserId = String(user?.id || user?._id || "");
  const myMember = activeWorkspace.members?.find((m) => {
    const memberId =
      typeof m.user === "object" ? getDocId(m.user) : String(m.user || "");
    return memberId === currentUserId;
  });
  const isAdmin = myMember?.role === "admin";
  const totalBudgeted = budgets.reduce(
    (sum, b) => sum + Number(b.limit || 0),
    0,
  );

  // Fetch budgets whenever workspace or valid period filters change
  useEffect(() => {
    const filters = {};
    const yearNum = Number(filterYear);
    if (
      filterMonth &&
      filterYear &&
      Number.isInteger(yearNum) &&
      yearNum >= 2000
    ) {
      filters.month = filterMonth;
      filters.year = filterYear;
    }
    dispatch(fetchBudgets({ workspaceId: activeId, filters }));
  }, [dispatch, activeId, filterMonth, filterYear]);

  // Clear stale error when switching workspaces or leaving the page
  useEffect(() => {
    return () => {
      dispatch(clearBudgetError());
    };
  }, [dispatch]);

  const resetForm = () => {
    setEditingId(null);
    setCategory("food");
    setLimit("");
    setMonth(getCurrentMonth());
    setYear(getCurrentYear());
  };

  const handleMonthFilterChange = (value) => {
    setFilterMonth(value);
    if (value && !filterYear) {
      setFilterYear(getCurrentYear());
    }
    if (!value) {
      setFilterYear("");
    }
  };

  const handleClearFilters = () => {
    setFilterMonth("");
    setFilterYear("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage("");

    const numericLimit = Number(limit);
    const numericMonth = Number(month);
    const numericYear = Number(year);

    if (!Number.isFinite(numericLimit) || numericLimit <= 0) return;

    try {
      if (editingId) {
        await dispatch(
          updateBudget({
            workspaceId: activeId,
            budgetId: editingId,
            limit: numericLimit,
          }),
        ).unwrap();
        setSuccessMessage("Budget limit updated.");
      } else {
        if (
          !Number.isInteger(numericMonth) ||
          numericMonth < 1 ||
          numericMonth > 12 ||
          !Number.isInteger(numericYear) ||
          numericYear < 2000
        ) {
          return;
        }

        await dispatch(
          createBudget({
            workspaceId: activeId,
            budgetData: {
              category,
              limit: numericLimit,
              month: numericMonth,
              year: numericYear,
            },
          }),
        ).unwrap();
        setSuccessMessage("Budget created.");
      }
      resetForm();
    } catch {
      // Error is stored in Redux state.budgets.error
    }
  };

  const startEdit = (budget) => {
    setSuccessMessage("");
    setEditingId(getDocId(budget));
    setCategory(budget.category || "food");
    setLimit(String(budget.limit ?? ""));
    setMonth(String(budget.month ?? getCurrentMonth()));
    setYear(String(budget.year ?? getCurrentYear()));
  };

  const handleDelete = async (budgetId) => {
    setSuccessMessage("");
    try {
      await dispatch(
        deleteBudget({ workspaceId: activeId, budgetId }),
      ).unwrap();
      if (editingId === budgetId) {
        resetForm();
      }
      setSuccessMessage("Budget deleted.");
    } catch {
      // Error is stored in Redux state.budgets.error
    }
  };

  const hasActiveFilters = Boolean(filterMonth || filterYear);
  const partialDateFilter = Boolean(
    (filterMonth && !filterYear) || (!filterMonth && filterYear),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Budgets
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monthly limits for{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {activeWorkspace.name}
            </span>{" "}
            ({budgets.length} {budgets.length === 1 ? "budget" : "budgets"})
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Total Budgeted
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
            ₹
            {totalBudgeted.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
      </div>

      {/* Feedback & RBAC Banners */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {successMessage}
        </div>
      )}

      {!isAdmin && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          You have <span className="font-semibold">member</span> access. Only
          workspace admins can create, edit, or delete monthly budgets.
        </div>
      )}

      {/* Create / Edit Budget Form (Admin Only) */}
      {isAdmin && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingId ? "Update budget limit" : "Set a monthly budget"}
              </h2>
              {editingId && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Only the monthly limit can be edited. Category and period are
                  locked.
                </p>
              )}
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
              >
                Cancel editing
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={Boolean(editingId)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Monthly Limit
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  placeholder="e.g. 5000"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Month
                </label>
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  disabled={Boolean(editingId)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500"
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
                  disabled={Boolean(editingId)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Save limit" : "Add budget"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Period Filter Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Month
            </label>
            <select
              value={filterMonth}
              onChange={(e) => handleMonthFilterChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">All months</option>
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
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              placeholder="e.g. 2026"
              className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="cursor-pointer rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Clear filters
            </button>
          )}
        </div>

        {partialDateFilter && (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
            Select both month and year to apply the period filter.
          </p>
        )}
      </section>

      {/* Budgets List */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Configured budgets
          </h2>
        </div>

        {loading ? (
          <p className="px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
            Loading budgets...
          </p>
        ) : budgets.length === 0 ? (
          <p className="px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
            No budgets found for the current period.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Period</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3 text-right">Monthly Limit</th>
                  {isAdmin && <th className="px-6 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {budgets.map((budget) => {
                  const budgetId = getDocId(budget);
                  const isEditingThis = editingId === budgetId;

                  return (
                    <tr
                      key={budgetId}
                      className={
                        isEditingThis
                          ? "bg-blue-50/50 dark:bg-blue-500/10"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }
                    >
                      <td className="px-6 py-4 font-medium whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {formatPeriod(budget.month, budget.year)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 capitalize dark:bg-slate-800 dark:text-slate-300">
                          {budget.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold whitespace-nowrap text-slate-900 dark:text-slate-100">
                        ₹
                        {Number(budget.limit).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => startEdit(budget)}
                              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                            >
                              Edit limit
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(budgetId)}
                              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/15"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function BudgetsPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    items: workspaces,
    activeWorkspaceId,
    loading: workspaceLoading,
    saving: workspaceSaving,
    error: workspaceError,
  } = useSelector((state) => state.workspaces);
  const {
    items: budgets,
    loading: budgetsLoading,
    saving,
    error,
  } = useSelector((state) => state.budgets);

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

  if (workspaceLoading) {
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
    <WorkspaceBudgets
      key={activeId}
      activeWorkspace={activeWorkspace}
      activeId={activeId}
      user={user}
      budgets={budgets}
      loading={budgetsLoading}
      saving={saving}
      error={error}
    />
  );
}
