import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
  requireWorkspaceAdmin,
  requireWorkspaceMember,
} from "../middleware/workspace.middleware.js";
import {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
  addMember,
  removeMember,
} from "../controllers/workspace.controller.js";

const router = Router();

router.use(protect);

router.post("/", createWorkspace);
router.get("/", getMyWorkspaces);

router.patch(
  "/:workspaceId",
  requireWorkspaceMember,
  requireWorkspaceAdmin,
  updateWorkspace,
);
router.post(
  "/:workspaceId/members",
  requireWorkspaceMember,
  requireWorkspaceAdmin,
  addMember,
);
router.delete(
  "/:workspaceId/members/:userId",
  requireWorkspaceMember,
  requireWorkspaceAdmin,
  removeMember,
);

export default router;
