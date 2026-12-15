import { AppError } from "../utils/AppError.js";
import { User } from "../models/user.model.js"; //Imports the User Mongoose model to query and create user accounts in MongoDB
import { signToken } from "../utils/token.js"; //Imports signToken helper function that signs a JWT containing the user's ID (sub) and expiration time.
import bcrypt from "bcryptjs"; //Imports bcryptjs to hash plain text passwords before saving them and to compare plain text passwords against stored hashes.

//POST register /api/auth/register
export const register = async (req, res) => {
  //Destructures name, email and password safely from req.body, falling back to {} if the request body is missing.
  const { name, email, password } = req.body ?? {};
  if (!name?.trim() || !email?.trim() || !password) {
    //Rejects missing or blank name and email ?trim() catches "" and checks !password without trimming because leading or trailing spaces in a password are valid characters chosen by the user.
    throw new AppError(400, "Name, email and password are required.");
  }
  if (password.length < 6) {
    //Enforces a minimum password length of 6 characters before doing any database or hashing work.
    throw new AppError(400, "Password must be at least 6 characters required.");
  }

  //Trims spaces and lowercases the email so "Pagu@example.com" and "pagu@example.com" are treated as the exact same account.
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail }); //Checks whether an account already uses that email and returns 409 conflict with a clear message before hitting MongoDB's 11000 uinque index.
  if (existingUser) {
    throw new AppError(409, "Email is already registered.");
  }

  //Generates a random salt and hashes the password using 10 salt rounds. Plain text passwords are never stored in MongoDB, so even a database leak does not reveal user passwords.
  const hashedPassword = await bcrypt.hash(password, 10);

  //Inserts the new user document into MongoDB with the trimmed name, normalized email, and hashed password.
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
  });

  //Signs a JWT right away so the user is logged in immediately after registering without having to log in a second time. user.id is Mongoose's buil in virtual getter that returns _id as a string.
  const token = signToken(user.id);

  //Responds with 201 created, the JWT token, and a clean user object ommitting the password hash.
  res.status(201).json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
};

//POST /api/auth/login
export const login = async (req, res) => {
  //Validates that both email and password were provided in the request body.
  const { email, password } = req.body ?? {};
  if (!email?.trim() || !password) {
    throw new AppError(400, "Email and password required.");
  }

  //Normalizes the login email so uppercase letters or accidental spaces still match the stored lowercase email.
  const normalizedEmail = email.trim().toLowerCase();

  //Looks up the user by email and explicitly adds .select("+password") because user.model.js marks password with select: false (hiding it from all normal queries).
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password",
  );
  if (!user) {
    //Rejects unknown emails with 401 Unauthorized using a generic message ("Invalid email or password") rather than "Email not found", preventing attackers from discovering which emails are registered.
    throw new AppError(401, "Invalid email or password.");
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    //Extracts the salt from user.password, hashes the incoming password with that same salt, and compares both hashes safely. If they do not match, it throws the exact same 401 error.
    throw new AppError(401, "Invalid email or password.");
  }
  const token = signToken(user.id);

  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
};

//GET
export const getMe = async (req, res) => {
  //Runs after the protect middleware has verified the JWT and set req.userId. Fetches the latest user document from MongoDB.
  const user = await User.findById(req.userId);
  if (!user) {
    throw new AppError(401, "User no longer exists.");
  }
  res.json({ user });
};
