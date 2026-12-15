import { AppError } from "../utils/AppError.js";
//Imports both models because monthly analytics combines actual spending from Expense with planned limits from Budget.
import { Expense } from "../models/expense.model.js";
import { Budget } from "../models/budget.model.js";

//Allowed categories
//Guarantees the API returns all 5 categories in a consistent order, even when a category has $0 spent and no budget set.
const ALLOWED_CATEGORIES = ["food", "travel", "software", "utilities", "other"];

export const getMonthlyAnalytics = async (req, res) => {
  const { month: rawMonth, year: rawYear } = req.query ?? {};

  //Resolve month & year (default to current UTC month/year if both omitted)
  let monthNum;
  let yearNum;

  //If the dashboard calls /analytics without query params on initial page load, defaults cleanly to the current UTC month (+1 because getUTCMonth() is 0-11) and UTC year.
  if (rawMonth === undefined && rawYear === undefined) {
    const now = new Date();
    monthNum = now.getUTCMonth() + 1; //getUTCMonth() is 0-indexed (0 = Jan, 11=Dec)
    yearNum = now.getUTCFullYear();
  } else {
    //Rejects partial queries (such as ?month=12 without year) and validates the both convert to valid integers (monthNum 1-12, yearNum >= 2000)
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

  //Builds the half open UTC date window [1st of month, 1st of next month] used to filter expenses cleanly across 28/29/30/31 day months and year boundaries.
  const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1));
  const endDate = new Date(Date.UTC(yearNum, monthNum, 1));

  //Run Expense aggregation and Budget lookup in parallel
  //Launches the expense aggregation and budget lookup simultaneously instead of waiting for one to finish before starting the other, cutting database latency roughly in half.
  const [expenseStats, budgets] = await Promise.all([
    Expense.aggregate([
      {
        // Stage 1: Filters expenses to this workspace and month. Unlike .find(), Modle.aggregate() does not automatically cast string IDs into ObjectIds so passing req.workspace._id (already a real ObjectId from requireWorspaceMember) is essential.
        $match: {
          workspace: req.workspace._id,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        //Stage 2: Groups filtered expenses by their category field (_id: "$category"), sums amount into spent, and counts documents into count.
        $group: {
          _id: "$category",
          spent: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]),
    //Runs in parallel to fetch any budget limits configured for this workpspace and period.
    Budget.find({
      workspace: req.workspace._id,
      month: monthNum,
      year: yearNum,
    }),
  ]);

  //Build O(1) lookup maps for expenses and budgets
  //Converts expenseStats from an array into a hash map keyed by category (expenseMap["food"] = { spent: 850, count: 1}), avoiding slow nested .find() loops later.
  const expenseMap = {};
  for (const item of expenseStats) {
    expenseMap[item._id] = { spent: item.spent, count: item.count };
  }

  //Converts budgets into a hash map keyed by category (budgetMap["food"] = 5000).
  const budgetMap = {};
  for (const b of budgets) {
    budgetMap[b.category] = b.limit;
  }

  //Merge all 5 categories and compute summary totals
  //Initializes running accumulators to sum workspace-wide totals as we iterate over the 5 categories.
  let totalSpent = 0;
  let totalBudget = 0;
  let expenseCount = 0;

  //Looks up each category in O(1) time; if no expenses exist fro that category, spent and count default to 0, and if no budget was set, limit defaults to null.
  const byCategory = ALLOWED_CATEGORIES.map((category) => {
    const spent = expenseMap[category]?.spent ?? 0;
    const count = expenseMap[category]?.count ?? 0;
    const limit = budgetMap[category] ?? null;

    totalSpent += spent;
    expenseCount += count;
    //Adds limit to totalBudget only when a budget actually exists for that category.
    if (limit !== null) {
      totalBudget += limit;
    }

    /* 
    Computes budget health metrics per category while guarding agianst division by null / 0 (returning null for unbudgeted categories instead of NaN or Infinity).
    isOverbudget flags true only when a budget exists and spending exceeds it.
    */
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

  //Applies the same Zero-division guard at the top-level summary so an empty month with no budgets returns null cleanly.
  const summaryRemaining = totalBudget > 0 ? totalBudget - totalSpent : null;
  const summaryUtilization =
    totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : null;

  //Returns one complete, chart ready JSON payload containing the active period, top-level KPI summary cards, adn per-category breakdown for React.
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
