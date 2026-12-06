import mongoose from "mongoose";
import { Workspace } from "../models/workspace.model.js";
import { User } from "../models/user.model.js";
import { AppError } from "../utils/AppError.js";

//POST createWorkspace
export const createWorkspace = async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    throw new AppError(400, "Name is required");
  }
  const workspace = await Workspace.create({
    name: name,
    owner: req.userId,
    members: [{ user: req.userId, role: "admin" }],
  });
  res.status(201).json({ workspace });
};

//GET getMyWorkspaces
export const getMyWorkspaces = async (req, res) => {
  const workspaces = await Workspace.find({ "members.user": req.userId });
  res.json({ workspaces });
};

//PATCH updateWorkspace
export const updateWorkspace = async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    throw new AppError(400, "Name is required");
  }
  req.workspace.name = name;
  await req.workspace.save();

  res.json({ workspace: req.workspace });
};

//POST addMember
export const addMember = async (req, res) => {
  const { email, role } = req.body ?? {};
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  const memberRole = role === undefined ? "member" : role;
  if (!["admin", "member"].includes(memberRole)) {
    throw new AppError(400, "Role must be either admin or member");
  }
  if (!normalizedEmail) {
    throw new AppError(400, "Email is required");
  }
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError(404, "User not found with that email");
  }
  const alreadyMember = req.workspace.members.some(
    (m) => m.user.toString() === user._id.toString(),
  );
  if (alreadyMember) {
    throw new AppError(409, "User is already a member of this workspace");
  }
  req.workspace.members.push({ user: user._id, role: memberRole });
  await req.workspace.save();

  res.json({ workspace: req.workspace });
};

//DELETE removeMember
export const removeMember = async (req, res) => {
  const userId = req.params.userId;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError(400, "Invalid User Id");
  }
  if (req.workspace.owner.toString() === userId) {
    throw new AppError(403, "Cannot remove the workspace owner");
  }
  const isMember = req.workspace.members.some(
    (m) => m.user.toString() === userId,
  );
  if (!isMember) {
    throw new AppError(404, "User is not a member of this workspace");
  }
  req.workspace.members = req.workspace.members.filter(
    (m) => m.user.toString() !== userId,
  );

  await req.workspace.save();
  res.json({ workspace: req.workspace });
};
