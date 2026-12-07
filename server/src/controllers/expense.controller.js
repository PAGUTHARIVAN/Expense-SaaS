import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";
import { Expense } from "../models/expense.model.js";
//Allowed Categories
const ALLOWED_CATEGORIES = ["food", "travel", "software", "utilities", "other"];

//POST createExpense
export const createExpense = async (req, res) => {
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
    throw new AppError(400, "Amount must be a positive number");
  }
  const amount = rawAmount;

  if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
    throw new AppError(400, "Invalid category");
  }
  const category = rawCategory;

  let date;
  if (rawDate !== undefined) {
    const parsedDate = new Date(rawDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError(400, "Invalid date");
    }
    date = parsedDate;
  }

  let notes;
  if (rawNotes !== undefined) {
    if (typeof rawNotes !== "string") {
      throw new AppError(400, "Invalid notes");
    }
    notes = rawNotes.trim();
  }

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

export const getExpenses = async (req, res) => {
  const filter = { workspace: req.workspace._id };
  const {
    month: rawMonth,
    year: rawYear,
    category: rawCategory,
  } = req.query ?? {};

  if (rawCategory !== undefined) {
    if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
      throw new AppError(400, "Invalid category");
    }
    filter.category = rawCategory;
  }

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
    const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1));
    const endDate = new Date(Date.UTC(yearNum, monthNum, 1));
    filter.date = { $gte: startDate, $lt: endDate };
  }

  const expenses = await Expense.find(filter).sort({ date: -1 });

  res.json({ expenses });
};

export const updateExpense = async (req, res) => {
  const { expenseId } = req.params ?? {};
  const { title, amount, category, date, notes } = req.body ?? {};
  if (!mongoose.Types.ObjectId.isValid(expenseId)) {
    throw new AppError(400, "Invalid Id format.");
  }
  const expense = await Expense.findOne({
    _id: expenseId,
    workspace: req.workspace._id,
  });
  if (!expense) {
    throw new AppError(404, "Not found.");
  }
  const isAdmin = req.workspaceRole === "admin";
  const isCreator = expense.createdBy.toString() === req.userId;
  if (!isAdmin && !isCreator) {
    throw new AppError(403, "You can only modify your own expenses");
  }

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

  await expense.save();

  res.json({ expense });
};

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

  await expense.deleteOne();

  res.json({ message: "Expense deleted successfully" });
};
