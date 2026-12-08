import { AppError } from "../utils/AppError.js";
import { Expense } from "../models/expense.model.js";
import { Budget } from "../models/budget.model.js";

//Allowed categories
const ALLOWED_CATEGORIES = ["food", "travel", "software", "utilities", "other"];

export const getMonthlyAnalytics = async (req, res) => {
  const { month: rawMonth, year: rawYear } = req.query ?? {};

  //Resolve month & year (default to current UTC month/year if both omitted)
  let monthNum;
  let yearNum;

  if (rawMonth === undefined && rawYear === undefined) {
    const now = new Date();
    monthNum = now.getUTCMonth() + 1; //getUTCMonth() is 0-indexed (0 = Jan, 11=Dec)
    yearNum = now.getUTCFullYear();
  } else {
    if (rawMonth === undefined || rawYear === undefined) {
      throw new AppError(400, "Both month and year are required");
    }
    monthNum = Number(rawMonth);
    yearNum = Number(rawYear);
    if (
      !Number.isInteger(monthNum) ||
      monthNum < 1 ||
      monthNum > 12 ||
      !Number.isInteger(yearNum) ||
      yearNum < 2000
    ) {
      throw new AppError(400, "Invalid month or year");
    }
  }

  const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1));
  const endDate = new Date(Date.UTC(yearNum, monthNum, 1));

  //Run Expense aggregation and Budget lookup in parallel
  const [expenseStats, budgets] = await Promise.all([
    Expense.aggregate([
      {
        $match: {
          workspace: req.workspace._id,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: "$category",
          spent: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]),
    Budget.find({
      workspace: req.workspace._id,
      month: monthNum,
      year: yearNum,
    }),
  ]);

  //Build O(1) lookup maps for expenses and budgets
  const expenseMap = {};
  for (const item of expenseStats) {
    expenseMap[item._id] = { spent: item.spent, count: item.count };
  }

  const budgetMap = {};
  for (const b of budgets) {
    budgetMap[b.category] = b.limit;
  }

  //Merge all 5 categories and compute summary totals
  let totalSpent = 0;
  let totalBudget = 0;
  let expenseCount = 0;

  const byCategory = ALLOWED_CATEGORIES.map((category) => {
    const spent = expenseMap[category]?.spent ?? 0;
    const count = expenseMap[category]?.count ?? 0;
    const limit = budgetMap[category] ?? null;

    totalSpent += spent;
    expenseCount += count;
    if (limit !== null) {
      totalBudget += limit;
    }

    const remaining = limit !== null ? limit - spent : null;
    const utilizationPercent =
      limit !== null ? Math.round((spent / limit) * 100) : null;
    const isOverBudget = limit !== null && spent > limit;

    return {
      category,
      spent,
      count,
      limit,
      remaining,
      utilizationPercent,
      isOverBudget,
    };
  });

  const summaryRemaining = totalBudget > 0 ? totalBudget - totalSpent : null;
  const summaryUtilization =
    totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : null;

  res.json({
    period: { month: monthNum, year: yearNum },
    summary: {
      totalSpent,
      totalBudget,
      remaining: summaryRemaining,
      utilizationPercent: summaryUtilization,
      expenseCount,
    },
    byCategory,
  });
};
