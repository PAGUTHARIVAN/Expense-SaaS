import { AppError } from "../utils/AppError.js";
/* 
Centralized Error Handler
Express's 4 parameter error-handling middleware; Express skips normal routes and jumps here whenever next(err) is called or an async controller throws an error (in Express 5).
*/
export const errorHandler = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500; // Extracts the HTTP status code from your custom AppError (err.status), third-party middleware errors (err.statusCode), or falls back to 500 for unexpected crashes.
  if (res.headersSent) {
    return next(err); // Safety guard: if response headers were already sent to the client, delegates to Express's default error handler so Node does not crash with ERR_HTTP_HEADERS_SENT
  }
  if (err.code === 11000) {
    // Converts MongoDB's duplicate key error (11000, such as duplicate emails or duplicate category budgets) into a clean HTTP 409 Conflict.
    return res.status(409).json({ error: "Duplicate entry already exists" });
  }
  if (status >= 500) {
    // Logs fullstack traces to your terminal only for real server bugs (500+), keeping logs clean during normal 4x user validation erros.
    console.error(err);
  }

  // Detects malformed JSON syntax rejected by express.json()
  const isBadJson = err.type === "entity.parse.failed";
  // Exposes descriptive messages for intentional AppError / 4xx errors while masking raw database or code crash messages behind "Internal server error" on 500 errors so internal stack traces never leak to attackers.
  const message = isBadJson
    ? "Invalid JSON body"
    : err instanceof AppError || status < 500
      ? err.message
      : "Internal server error";

  res.status(status).json({ error: message }); // Sends one uniform { error: ""} JSON contract for every error in your application
};
