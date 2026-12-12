import { AppError } from "../utils/AppError.js";
import mongoose from "mongoose";
import { Workspace } from "../models/workspace.model.js";

//Multi-Tenancy & RBAC Guards
export const requireWorkspaceMember = async (req, res, next) => {
  // An async middleware that verifies workspace existence and confirms the logged-in user belongs to that workspace.
  const { workspaceId } = req.params ?? {}; // Safely reads :workspaceId from the route parameters (??) {} prevents crashes if req.params is undefined.

  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    return next(new AppError(400, "Invalid workspace ID")); // Checks whether workspaceId is a valid 24-character MongoDB ObjectId before querying the database, preventing Mongoose from throwing an unhandled CastError (500).
  }

  const workspace = await Workspace.findById(workspaceId); // Fetches the workspace document from MongoDB
  if (!workspace) {
    // Returns 404 if the ID had a valid format but no workspace exists with that ID.
    return next(new AppError(404, "Workspace not found"));
  }

  const member = workspace.members.find(
    // Searches the workspace's embedded members array for an entry matching req.userId (which protect set earlier).
    (m) => m.user.toString() === req.userId,
  );

  if (!member) {
    // Blocks authenticated users who do not belong to this workspace (403 Forbidden)
    return next(new AppError(403, "You are not a member of this workspace"));
  }

  // Attaches the fetched workspace document and the user's role ("admin" or "member") onto req so controllers never have to query Workspace.findById a second time, then passes control forward.
  req.workspace = workspace;
  req.workspaceRole = member.role;
  next();
};

// Synchronous RBAC guard placed immediately after requireWorkspaceMember; if req.workspaceRole !== "admin", it forwards 403 Admin access required, otherwise it calls next()
export const requireWorkspaceAdmin = (req, res, next) => {
  if (req.workspaceRole !== "admin") {
    return next(new AppError(403, "Admin access required"));
  }
  next();
};
