import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { getDocId } from "../workspaces/workspaceSlice.js";
import {
  clearExpenseError,
  createExpense,
  deleteExpense,
  fetchExpenses,
  updateExpense,
} from "./expenseSlice.js";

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

const getTodayInputValue = () => new Date().toISOString().slice(0, 10);

const formatExpenseDate = (isoDate) => {
  if (!isoDate) return "-";
  return new Date(isoDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

function WorkspaceExpenses({
  activeWorkspace,
  activeId,
  user,
  expenses,
  loading,
  saving,
  error,
}) {
  const dispatch = useDispatch();

  // Filters
  const [filterCategory, setFilterCategory] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  // Create / Edit Form
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("food");
  const [date, setDate] = useState(getTodayInputValue);
  const [notes, setNotes] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Derived RBAC & totals
  const currentUserId = String(user?.id || user?._id || "");
  const myMember = activeWorkspace.members?.find((m) => {
    const memberId =
      typeof m.user === "object" ? getDocId(m.user) : String(m.user || "");
    return memberId === currentUserId;
  });
  const isAdmin = myMember?.role === "admin";
  const totalSpent = expenses.reduce(
    (sum, exp) => sum + Number(exp.amount || 0),
    0,
  );

  // Fetch expenses whenever workspace or valid filters change
  useEffect(() => {
    const filters = {};
    if (filterCategory) {
      filters.category = filterCategory;
    }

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

    dispatch(fetchExpenses({ workspaceId: activeId, filters }));
  }, [dispatch, activeId, filterCategory, filterMonth, filterYear]);

  // Clear stale error when switching workspaces or leaving the page
  useEffect(() => {
    return () => {
      dispatch(clearExpenseError());
    };
  }, [dispatch]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setAmount("");
    setCategory("food");
    setDate(getTodayInputValue());
    setNotes("");
  };

  const handleMonthChange = (value) => {
    setFilterMonth(value);
    if (value && !filterYear) {
      setFilterYear(String(new Date().getFullYear()));
    }
    if (!value) {
      setFilterYear("");
    }
  };

  const handleClearFilters = () => {
    setFilterCategory("");
    setFilterMonth("");
    setFilterYear("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage("");

    const trimmedTitle = title.trim();
    const numericAmount = Number(amount);
    if (
      !trimmedTitle ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return;
    }

    const payload = {
      title: trimmedTitle,
      amount: numericAmount,
      category,
      notes: notes.trim(),
    };
    if (date) {
      payload.date = date;
    }

    try {
      if (editingId) {
        await dispatch(
          updateExpense({
            workspaceId: activeId,
            expenseId: editingId,
            updates: payload,
          }),
        ).unwrap();
        setSuccessMessage("Expense updated.");
      } else {
        await dispatch(
          createExpense({
            workspaceId: activeId,
            expenseData: payload,
          }),
        ).unwrap();
        setSuccessMessage("Expense added.");
      }
      resetForm();
    } catch {
      // Error is stored in Redux state.expenses.error
    }
  };

  const startEdit = (expense) => {
    setSuccessMessage("");
    setEditingId(getDocId(expense));
    setTitle(expense.title || "");
    setAmount(String(expense.amount ?? ""));
    setCategory(expense.category || "food");
    setDate(expense.date ? expense.date.slice(0, 10) : "");
    setNotes(expense.notes || "");
  };

  const handleDelete = async (expenseId) => {
    setSuccessMessage("");
    try {
      await dispatch(
        deleteExpense({ workspaceId: activeId, expenseId }),
      ).unwrap();
      if (editingId === expenseId) {
        resetForm();
      }
      setSuccessMessage("Expense deleted.");
    } catch {
      // Error is stored in Redux state.expenses.error
    }
  };

  const hasActiveFilters = Boolean(filterCategory || filterMonth || filterYear);
  const partialDateFilter = Boolean(
    (filterMonth && !filterYear) || (!filterMonth && filterYear),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Expenses
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tracking{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {activeWorkspace.name}
            </span>{" "}
            ({expenses.length} {expenses.length === 1 ? "item" : "items"})
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Filtered Total
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
            ₹
            {totalSpent.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>
      </div>

      {/* Feedback Banners */}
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

      {/* Create / Edit Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId ? "Edit expense" : "Add an expense"}
          </h2>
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
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Team lunch"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Amount
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Receipt details or short note"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              />
            </div>

            <div className="flex gap-2">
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
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Add expense"}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Filter Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Category
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 capitalize outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Month
            </label>
            <select
              value={filterMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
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
            Select both month and year to apply the date filter.
          </p>
        )}
      </section>

      {/* Expenses List */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Expense history
          </h2>
        </div>

        {loading ? (
          <p className="px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
            Loading expenses...
          </p>
        ) : expenses.length === 0 ? (
          <p className="px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
            No expenses found for the current filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Title &amp; Notes</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {expenses.map((expense) => {
                  const expenseId = getDocId(expense);
                  const createdById =
                    typeof expense.createdBy === "object"
                      ? getDocId(expense.createdBy)
                      : String(expense.createdBy || "");
                  const canModify = isAdmin || createdById === currentUserId;
                  const isEditingThis = editingId === expenseId;

                  return (
                    <tr
                      key={expenseId}
                      className={
                        isEditingThis
                          ? "bg-blue-50/50 dark:bg-blue-500/10"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {formatExpenseDate(expense.date)}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {expense.title}
                        </p>
                        {expense.notes && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {expense.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 capitalize dark:bg-slate-800 dark:text-slate-300">
                          {expense.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold whitespace-nowrap text-slate-900 dark:text-slate-100">
                        ₹
                        {Number(expense.amount).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {canModify ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => startEdit(expense)}
                              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(expenseId)}
                              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/15"
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            Read only
                          </span>
                        )}
                      </td>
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

export default function ExpensesPage() {
  const { user } = useSelector((state) => state.auth);
  const {
    items: workspaces,
    activeWorkspaceId,
    loading: workspacesLoading,
  } = useSelector((state) => state.workspaces);
  const {
    items: expenses,
    loading: expensesLoading,
    saving,
    error,
  } = useSelector((state) => state.expenses);

  const activeWorkspace = workspaces.find(
    (w) => getDocId(w) === activeWorkspaceId,
  );
  const activeId = getDocId(activeWorkspace);

  if (workspacesLoading) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Loading workspace...
      </p>
    );
  }

  if (!activeWorkspace) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          No workspace selected
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Create or select a workspace before tracking expenses.
        </p>
        <Link
          to="/members"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Go to Members &amp; Settings
        </Link>
      </div>
    );
  }

  return (
    <WorkspaceExpenses
      key={activeId}
      activeWorkspace={activeWorkspace}
      activeId={activeId}
      user={user}
      expenses={expenses}
      loading={expensesLoading}
      saving={saving}
      error={error}
    />
  );
}
