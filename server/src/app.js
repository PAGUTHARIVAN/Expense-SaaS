import express from "express";
import cors from "cors";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import workspaceRoutes from "./routes/workspace.routes.js";
import expenseRoutes from "./routes/expense.routes.js";
import budgetRoutes from "./routes/budget.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
//App creation
const app = express();
app.disable("x-powered-by");

//AllowedOrigins only be allowed
const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "10kb" }));

//Api health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

//middlewares
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/workspaces/:workspaceId/expenses", expenseRoutes);
app.use("/api/workspaces/:workspaceId/budgets", budgetRoutes);
app.use("/api/workspaces/:workspaceId/analytics", analyticsRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
