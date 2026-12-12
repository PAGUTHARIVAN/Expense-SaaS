import jwt from "jsonwebtoken"; //jsonwebtoken to verify JWT signatures.
import { AppError } from "../utils/AppError.js"; //to attach HTTP status codes to authentication errros.

export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization; //Reads the Authorization header from the incoming HTTP request (expected format: "Bearer token")
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError(401, "Unauthorized, token missing."));
  }
  const token = authHeader.split(" ")[1]; // Splits "Bearer eyjhbg..." at the space and extracts index 1 (the raw JWT string)
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // Verifies the token's cryptographic signature using JWT_SECRET and checks that it has not expired (exp), returing the decoded payload object
    req.userId = decoded.sub; // Attaches the logged-in user's ID (sub = subject) onto req so downstream middlewares and controllers know who made the request.
    next(); // next() to continue.
  } catch (error) {
    // Cateches tampered, malformed, or expired token errors thrown by jwt.verify and forward a clean 401 error
    return next(new AppError(401, "Invalid or Expired token."));
  }
};
