import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";
import workspaceReducer from "../features/workspaces/workspaceSlice.js";
import expenseReducer from "../features/expenses/expenseSlice.js";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspaces: workspaceReducer,
    expenses: expenseReducer,
  },
});
