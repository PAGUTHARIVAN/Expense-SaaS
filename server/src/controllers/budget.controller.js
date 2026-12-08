import { AppError } from "../utils/AppError.js";
import { Budget } from "../models/budget.model.js";
import mongoose from "mongoose";

//Allowed Categories
const ALLOWED_CATEGORIES = ["food", "travel", "software", "utilities", "other"];

export const createBudget = async (req, res) => {
  const {
    category: rawCategory,
    limit: rawLimit,
    month: rawMonth,
    year: rawYear,
  } = req.body ?? {};

  if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
    throw new AppError(400, "Invalid category");
  }
  if (
    typeof rawLimit !== "number" ||
    !Number.isFinite(rawLimit) ||
    rawLimit <= 0
  ) {
    throw new AppError(400, "Limit must be a positive number");
  }
  if (
    typeof rawMonth !== "number" ||
    !Number.isInteger(rawMonth) ||
    rawMonth < 1 ||
    rawMonth > 12
  ) {
    throw new AppError(400, "Month must be an integer between 1 and 12");
  }
  if (
    typeof rawYear !== "number" ||
    !Number.isInteger(rawYear) ||
    rawYear < 2000
  ) {
    throw new AppError(400, "Year must be an integer >= 2000");
  }
  const budget = await Budget.create({
    workspace: req.workspace._id,
    createdBy: req.userId,
    category: rawCategory,
    limit: rawLimit,
    month: rawMonth,
    year: rawYear,
  });

  res.status(201).json({ budget });
};

export const getBudgets = async (req, res) => {
  const filter = { workspace: req.workspace._id };

  const { month: rawMonth, year: rawYear } = req.query ?? {};

  if (rawMonth !== undefined || rawYear !== undefined) {
    if (rawMonth === undefined || rawYear === undefined) {
      throw new AppError(400, "Both month and year are required");
    }
    const monthNum = Number(rawMonth);
    const yearNum = Number(rawYear);
    if (
      !Number.isInteger(monthNum) ||
      monthNum < 1 ||
      monthNum > 12 ||
      !Number.isInteger(yearNum) ||
      yearNum < 2000
    ) {
      throw new AppError(400, "Invalid month or year");
    }
    filter.month = monthNum;
    filter.year = yearNum;
  }

  const budgets = await Budget.find(filter).sort({
    year: -1,
    month: -1,
    category: 1,
  });

  res.json({ budgets });
};

export const updateBudget = async (req, res) => {
  const { budgetId } = req.params ?? {};
  const { limit } = req.body ?? {};
  if (!mongoose.Types.ObjectId.isValid(budgetId)) {
    throw new AppError(400, "Invalid budget Id format");
  }
  if (!Number.isFinite(limit) || limit <= 0 || typeof limit !== "number") {
    throw new AppError(400, "Invalid limit");
  }
  const budget = await Budget.findOne({
    _id: budgetId,
    workspace: req.workspace._id,
  });
  if (!budget) {
    throw new AppError(404, "Not found");
  }
  budget.limit = limit;
  await budget.save();

  res.json({ budget });
};

export const deleteBudget = async (req, res) => {
  const { budgetId } = req.params ?? {};
  if (!mongoose.Types.ObjectId.isValid(budgetId)) {
    throw new AppError(400, "Invalid budget Id");
  }
  const budget = await Budget.findOne({
    _id: budgetId,
    workspace: req.workspace._id,
  });
  if (!budget) {
    throw new AppError(404, "Not found");
  }
  await budget.deleteOne();

  res.json({ message: "Budget deleted successfully" });
};
