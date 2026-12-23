import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";
import workspaceReducer from "../features/workspaces/workspaceSlice.js";
import expenseReducer from "../features/expenses/expenseSlice.js";
import budgetReducer from "../features/budgets/budgetSlice.js";
import analyticsReducer from "../features/analytics/analyticsSlice.js";
import themeReducer from "../features/theme/themeSlice.js";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspaces: workspaceReducer,
    expenses: expenseReducer,
    budgets: budgetReducer,
    analytics: analyticsReducer,
    theme: themeReducer,
  },
});
