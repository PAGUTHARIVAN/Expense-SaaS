import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../middleware/workspace.middleware.js";
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../controllers/expense.controller.js";

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);

router.get("/", getExpenses);
router.post("/", createExpense);
router.patch("/:expenseId", updateExpense);
router.delete("/:expenseId", deleteExpense);

export default router;
