import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";
import { Expense } from "../models/expense.model.js";
//Allowed Categories
//Defines a single source of truth for valid categories so controllers reject invalid values with 400 before hitting Mongoose validation (500)
const ALLOWED_CATEGORIES = ["food", "travel", "software", "utilities", "other"];

//POST createExpense
export const createExpense = async (req, res) => {
  //Safely extracts incoming JSON fields with ?? {} (so an empty body never crashes) and renames them raw* to separate unvalidated input from clean values
  const {
    title: rawTitle,
    amount: rawAmount,
    category: rawCategory,
    date: rawDate,
    notes: rawNotes,
  } = req.body ?? {};

  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (!title) {
    throw new AppError(400, "Title is required");
  }

  if (
    typeof rawAmount !== "number" ||
    !Number.isFinite(rawAmount) ||
    rawAmount <= 0
  ) {
    throw new AppError(400, "Amount must be a positive number"); // Check three conditions together: amount must be a JS number (not "500"), must be finite (Number.isFinite) blocks NaN and Infinity, which both have typeof === "number", and must be strictly greater then 0.
  }
  const amount = rawAmount;

  if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
    //Ensures category matches one of the 5 whitlelisted strings.
    throw new AppError(400, "Invalid category");
  }
  const category = rawCategory;

  let date;
  //Handles optional Date: if omitted (undefined), date stays undefined so expense.model.js applies default: Date.now. If provided, new Date(rawDate) parses it, and Number.isNaN(parsedDate.getTime()) crashes invalid strings like "not-a-date" (because new Date("abc") returns an Invalid Date Object whose .getTime() is Nan)
  if (rawDate !== undefined) {
    const parsedDate = new Date(rawDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError(400, "Invalid date");
    }
    date = parsedDate;
  }

  let notes;
  //Handles optional notes: if omitted, Mongoose applies default: ""; if provided, ensures it is a string and trims whitespace.
  if (rawNotes !== undefined) {
    if (typeof rawNotes !== "string") {
      throw new AppError(400, "Invalid notes");
    }
    notes = rawNotes.trim();
  }

  //Saves the expense tied to req.workspace._id (multi-tenant isolation) and req.userId (audit ownership), then responds with 201 Created.
  const expense = await Expense.create({
    workspace: req.workspace._id,
    createdBy: req.userId,
    title,
    amount,
    category,
    notes,
    date,
  });

  res.status(201).json({ expense });
};

//GET getExpenses
export const getExpenses = async (req, res) => {
  //Initializes the MongoDB query filter with workspace: req.workspace._id so expenses from other workspaces can never leak into the result.
  const filter = { workspace: req.workspace._id };
  //Reads optional query string parameters (?month=12&year=2026&category=food) from req.query.
  const {
    month: rawMonth,
    year: rawYear,
    category: rawCategory,
  } = req.query ?? {};

  //Validates category if present in the URL and adds it to filter.
  if (rawCategory !== undefined) {
    if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
      throw new AppError(400, "Invalid category");
    }
    filter.category = rawCategory;
  }

  //Allows filtering by month/year only when both are supplied together; rejects partial pairs like ?month=12 alone with 400.
  if (rawMonth !== undefined || rawYear !== undefined) {
    if (rawMonth === undefined || rawYear === undefined) {
      throw new AppError(400, "Both month and year are required");
    }
    //Converts URL query strings (which always arrive as strings in Express) into numbers and verifies monthNum is an integer 1-12 and yearNum is an integer >= 2000.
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
    /*
    Builds a half open UTC date window [startDate, enDate).
    Javascript's Date.UTC uses 0-indexed months (0 = Jan, 11 = Dec),
    so monthNum - 1 gives the 1st of the requested month at 
    00:00:00.000Z, and monthNum gives the 1st of the next month
    (automatically rolling December 12 into January of yearNum + 1)
    Using $gte (inclusive start) and $lt (strictly before next month)
    avoids 28/30/31 day and leap-year edge cases.
    */
    const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1));
    const endDate = new Date(Date.UTC(yearNum, monthNum, 1));
    filter.date = { $gte: startDate, $lt: endDate };
  }

  //Queries MongoDB using your { workspace: 1, date: -1 } compound index (newest first) and returns 200 ok.
  const expenses = await Expense.find(filter).sort({ date: -1 });
  res.json({ expenses });
};

//PATCH updateExpense
export const updateExpense = async (req, res) => {
  const { expenseId } = req.params ?? {};
  const { title, amount, category, date, notes } = req.body ?? {};
  if (!mongoose.Types.ObjectId.isValid(expenseId)) {
    //Rejects malformed :expenseId strings with 400 before querying MongoDB so Mongoose does not throw a CastError.
    throw new AppError(400, "Invalid Id format.");
  }

  //Anti-IDOR lookup - queries by both _id and workspace: req.workspace._id. Even if a user guesses an expenseId from another workspace, findone returns null (404).
  const expense = await Expense.findOne({
    _id: expenseId,
    workspace: req.workspace._id,
  });
  if (!expense) {
    throw new AppError(404, "Not found.");
  }

  //Enforces fine-grained RBAC: workspace admin s can edit any expense in the workspace, whereas regular member s can edit only expenses they created (expense.createdBy).
  const isAdmin = req.workspaceRole === "admin";
  const isCreator = expense.createdBy.toString() === req.userId;
  if (!isAdmin && !isCreator) {
    throw new AppError(403, "You can only modify your own expenses");
  }

  //Implements true PATCH partial-update semantics: only fields explicitly included in req.body are validated and updated on expense, leaving untouched fields intact.
  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      throw new AppError(400, "Title must be a non-empty string");
    }
    expense.title = title.trim();
  }

  if (amount !== undefined) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      throw new AppError(400, "Amount must be a positive number");
    }
    expense.amount = amount;
  }

  if (category !== undefined) {
    if (!ALLOWED_CATEGORIES.includes(category)) {
      throw new AppError(400, "Invalid category");
    }
    expense.category = category;
  }

  if (date !== undefined) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError(400, "Invalid date");
    }
    expense.date = parsedDate;
  }

  if (notes !== undefined) {
    if (typeof notes !== "string") {
      throw new AppError(400, "Notes must be a string");
    }
    expense.notes = notes.trim();
  }

  await expense.save(); //Persists all changes in a single database write (updating updatedAt automatically) and returns 200 ok.

  res.json({ expense });
};

//DELETE deleteExpense
export const deleteExpense = async (req, res) => {
  const { expenseId } = req.params ?? {};
  if (!mongoose.Types.ObjectId.isValid(expenseId)) {
    throw new AppError(400, "Invalid expense ID");
  }
  const expense = await Expense.findOne({
    _id: expenseId,
    workspace: req.workspace._id,
  });
  if (!expense) {
    throw new AppError(404, "Not found");
  }
  const isAdmin = req.workspaceRole === "admin";
  const isCreator = expense.createdBy.toString() === req.userId;
  if (!isAdmin && !isCreator) {
    throw new AppError(403, "You can only delete your own expenses");
  }

  await expense.deleteOne(); //Deletes the fetched document from MongoDB and returns 200 Ok with confirmation message.

  res.json({ message: "Expense deleted successfully" });
};
