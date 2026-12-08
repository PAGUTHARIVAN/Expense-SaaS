import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
  requireWorkspaceMember,
  requireWorkspaceAdmin,
} from "../middleware/workspace.middleware.js";
import {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from "../controllers/budget.controller.js";

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);

router.get("/", getBudgets);
router.post("/", requireWorkspaceAdmin, createBudget);
router.patch("/:budgetId", requireWorkspaceAdmin, updateBudget);
router.delete("/:budgetId", requireWorkspaceAdmin, deleteBudget);

export default router;
