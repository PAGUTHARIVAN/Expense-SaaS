import mongoose from "mongoose";
import { Workspace } from "../models/workspace.model.js";
import { User } from "../models/user.model.js";
import { AppError } from "../utils/AppError.js";

//POST createWorkspace
export const createWorkspace = async (req, res) => {
  //Defines an asynchronous route handler; only protect runs before this route because the workspace does not exist yet.
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    //Rejects missing or blank workspace names (" ") with 400 Bad Request before touching MongoDB.
    throw new AppError(400, "Name is required");
  }
  const workspace = await Workspace.create({
    //Inserts the new document into MongoDB, setting the logged-in user (req.userId) as owner and adding them to members with role: "admin" so they immediately pass requireWorkspaceMember and requireWorkspaceAdmin on susequent requests.
    name: name,
    owner: req.userId,
    members: [{ user: req.userId, role: "admin" }],
  });
  res.status(201).json({ workspace }); //Responds with HTTP 201 Created and the serialized workspace object
};

//GET getMyWorkspaces
export const getMyWorkspaces = async (req, res) => {
  //Uses MongoDB dot notation ("members.user") to find every workspace whose members array contains an object with user matching req.userId (powered by your multikey index). Mongoose automatically casts req.userId from a string to an ObjectId inside .find()
  const workspaces = await Workspace.find({ "members.user": req.userId });
  res.json({ workspaces });
};

//PATCH updateWorkspace
export const updateWorkspace = async (req, res) => {
  //Validates the new workspace name using the same safe string check as createWorkspace (requireWorkspaceMember and requireWorkspaceAdmin) have already confirmed the caller is an admin of this workspace
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    throw new AppError(400, "Name is required");
  }
  req.workspace.name = name; //Updates the name property directly on the Mongoose document already fetched and attached to req.workspace by requireWorkspaceMember, avoiding a duplicate Workspace.findById database query.
  await req.workspace.save(); //Writes the modified document back to MongoDB(updating updatedAt automatically) and returns 200 ok with the updated workspace.

  res.json({ workspace: req.workspace });
};

//POST addMember
export const addMember = async (req, res) => {
  const { email, role } = req.body ?? {};
  //Trims whitespace and converts email to lowercase so it matches how user.model.js stores emails.
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  const memberRole = role === undefined ? "member" : role;
  //Defaults role to "member" if the client did not specify one.
  if (!["admin", "member"].includes(memberRole)) {
    //Whitelist check that rejects invalid roles with 400 before hitting Mongoose validation.
    throw new AppError(400, "Role must be either admin or member");
  }
  if (!normalizedEmail) {
    //Rejects blank emails upfront before querying the users collection.
    throw new AppError(400, "Email is required");
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    //Looks up the registered user in MongoDB and returns 404 if no account exists with that email.
    throw new AppError(404, "User not found with that email");
  }

  const alreadyMember = req.workspace.members.some(
    (m) => m.user.toString() === user._id.toString(),
    //Checks whether the user is already inside req.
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
  //Reads the target member's user ID from the URL path (:userID)
  const userId = req.params.userId;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    //Ensures userId is a valid 24-hex character ObjectId string before running any logic
    throw new AppError(400, "Invalid User Id");
  }
  if (req.workspace.owner.toString() === userId) {
    //Enforces a core business rule: even an admin cannot remove the workspace creator (owner). toString() converts the owner ObjectId into a string so it matches userId from req.params
    throw new AppError(403, "Cannot remove the workspace owner");
  }
  const isMember = req.workspace.members.some(
    (m) => m.user.toString() === userId,
  );
  if (!isMember) {
    //Confirms the target user is actually in members; otherwise returns 404
    throw new AppError(404, "User is not a member of this workspace");
  }

  req.workspace.members = req.workspace.members.filter(
    (m) => m.user.toString() !== userId,
    //Replaces members with a new array containing every member whose user ID does not match userId
  );

  await req.workspace.save();
  //Persists the filtered array to MongoDB and returns 200 ok with the updated workspace
  res.json({ workspace: req.workspace });
};
