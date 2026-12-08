import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../middleware/workspace.middleware.js";
import { getMonthlyAnalytics } from "../controllers/analytics.controller.js";

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);

router.get("/", getMonthlyAnalytics);

export default router;
