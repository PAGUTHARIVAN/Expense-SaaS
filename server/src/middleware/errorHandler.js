import { AppError } from "../utils/AppError.js";

export const errorHandler = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;

  if (res.headersSent) {
    return next(err);
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: "Duplicate entry already exists" });
  }
  if (status >= 500) {
    console.error(err);
  }
  const isBadJson = err.type === "entity.parse.failed";
  const message = isBadJson
    ? "Invalid JSON body"
    : err instanceof AppError || status < 500
      ? err.message
      : "Internal server error";

  res.status(status).json({ error: message });
};
