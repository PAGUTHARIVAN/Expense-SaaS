import { AppError } from "../utils/AppError.js";
import { Budget } from "../models/budget.model.js"; //Imports the Budget Mongoose mdoel to create, query, update, and delete monthly budget records in MongoDB.
import mongoose from "mongoose";

//Allowed Categories
//Defines the exact 5 valid categories matching budget.model.js and expense.model.js so invalid categories are rejected cleanly with 400 before reaching Mongoose.
const ALLOWED_CATEGORIES = ["food", "travel", "software", "utilities", "other"];

//POST createBudget
export const createBudget = async (req, res) => {
  //Destructures the four required fields from req.body safely ?? {} avoids a crash when req.body is empty and renames them raw* to mark unvalidated client input
  const {
    category: rawCategory,
    limit: rawLimit,
    month: rawMonth,
    year: rawYear,
  } = req.body ?? {};

  //Verifies rawCategory is one of the 5 allowed strings; if missing (undefined) or misspelled ("food"), .includes() returns false and throws 400
  if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
    throw new AppError(400, "Invalid category");
  }

  //Checks three rules in order: rawLimit must be a JSON number (rejecting strings like "5000"), must be finite (blocing NaN and Infinity), and must be greater than 0 (preventing division by zero in analytics).
  if (
    typeof rawLimit !== "number" ||
    !Number.isFinite(rawLimit) ||
    rawLimit <= 0
  ) {
    throw new AppError(400, "Limit must be a positive number");
  }

  //Confirms rawMonth is a whole number (Number.isInteger rejects decimals like 5.5) between 1 (January) and 12 (December).
  if (
    typeof rawMonth !== "number" ||
    !Number.isInteger(rawMonth) ||
    rawMonth < 1 ||
    rawMonth > 12
  ) {
    throw new AppError(400, "Month must be an integer between 1 and 12");
  }

  //Confirms rawYear is an integer 2000 or higher, matching the min: 2000 rule in budget.model.js
  if (
    typeof rawYear !== "number" ||
    !Number.isInteger(rawYear) ||
    rawYear < 2000
  ) {
    throw new AppError(400, "Year must be an integer >= 2000");
  }

  //Inserts the new budget tied to req.workspace._id and req.userId. if an admin tries to create a second budget for the same workspace + year + month + category, MongoDB's unique compound index throws error 11000, which errorHandler.js automatically converts into 409 conflict.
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

//GET getBudgets
export const getBudgets = async (req, res) => {
  //Starts the MongoDB query filter with workspace: req.workspace._id so budgets from other workspaces remain completely isolated.
  const filter = { workspace: req.workspace._id };

  const { month: rawMonth, year: rawYear } = req.query ?? {}; //Reads optional query string from the URL.

  //Runs period validation only when at least one of month or year is supplied in the query string; if both are omitted, filter stays { workspace: req.workspace._id } and returns all budgets for that workspace.
  if (rawMonth !== undefined || rawYear !== undefined) {
    if (rawMonth === undefined || rawYear === undefined) {
      //Rejects incomplete period queries (such as ?month=12 without year) with 400 Bad Request.
      throw new AppError(400, "Both month and year are required");
    }
    //Converts URL query values (which Express parses as strings like "12") into numbers using Number(...) then checks Number.isInteger(...), 1-12 and >= 2000.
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
    //Add month and year directly to filter unlike Expense (which queries a Date range), Budget stores month and year as plain integer fields.
    filter.month = monthNum;
    filter.year = yearNum;
  }

  //Queries matching budgets sorted newest-first (year: -1, month: -1) and alphabetically by category (1) whithin each month, then returns 200 ok.
  const budgets = await Budget.find(filter).sort({
    year: -1,
    month: -1,
    category: 1,
  });

  res.json({ budgets });
};

//PATCH updateBudget
export const updateBudget = async (req, res) => {
  const { budgetId } = req.params ?? {};
  const { limit } = req.body ?? {};
  if (!mongoose.Types.ObjectId.isValid(budgetId)) {
    throw new AppError(400, "Invalid budget Id format");
  }
  if (!Number.isFinite(limit) || limit <= 0 || typeof limit !== "number") {
    throw new AppError(400, "Invalid limit");
  }

  //Anti-IDOR lookup - requires both _id and workspace: req.workspace._id to match so an admin in Workspace A cannot modify a budget belonging to Workspace B.
  const budget = await Budget.findOne({
    _id: budgetId,
    workspace: req.workspace._id,
  });
  if (!budget) {
    throw new AppError(404, "Not found");
  }
  budget.limit = limit; //Updates limit on the fetched Mongoose document, persists it to MongoDB (updating updatedAt automatically), and returns 200 OK
  await budget.save();

  res.json({ budget });
};

//DELETE deleteBudget
export const deleteBudget = async (req, res) => {
  const { budgetId } = req.params ?? {};
  if (!mongoose.Types.ObjectId.isValid(budgetId)) {
    throw new AppError(400, "Invalid budget Id");
  }
  //Fetches the Budget scoped strictly to req.workspace._id, returing 404 if it does not exist in this workspace.
  const budget = await Budget.findOne({
    _id: budgetId,
    workspace: req.workspace._id,
  });
  if (!budget) {
    throw new AppError(404, "Not found");
  }
  //Removes the document from MongoDB and responds with 200 Ok and a confirmation message.
  await budget.deleteOne();

  res.json({ message: "Budget deleted successfully" });
};
