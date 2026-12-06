import { AppError } from "../utils/AppError.js";
import mongoose from "mongoose";
import { Workspace } from "../models/workspace.model.js";

export const requireWorkspaceMember = async (req, res, next) => {
  const { workspaceId } = req.params ?? {};
  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    return next(new AppError(400, "Invalid workspace ID"));
  }
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return next(new AppError(404, "Workspace not found"));
  }
  const member = workspace.members.find(
    (m) => m.user.toString() === req.userId,
  );
  if (!member) {
    return next(new AppError(403, "You are not a member of this workspace"));
  }

  req.workspace = workspace;
  req.workspaceRole = member.role;
  next();
};

export const requireWorkspaceAdmin = (req, res, next) => {
  if (req.workspaceRole !== "admin") {
    return next(new AppError(403, "Admin access required"));
  }
  next();
};
