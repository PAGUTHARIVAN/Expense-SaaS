import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios.js";
import { logout } from "../auth/authSlice.js";
import { setActiveWorkspace, getDocId } from "../workspaces/workspaceSlice.js";

export const fetchExpenses = createAsyncThunk(
  "expenses/fetchAll",
  async ({ workspaceId, filters }, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/workspaces/${workspaceId}/expenses`, {
        params: filters,
      });
      return data.expenses;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Fetch expenses failed.",
      );
    }
  },
);

export const createExpense = createAsyncThunk(
  "expenses/create",
  async ({ workspaceId, expenseData }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(
        `/workspaces/${workspaceId}/expenses`,
        expenseData,
      );
      return data.expense;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Create expense failed.",
      );
    }
  },
);

export const updateExpense = createAsyncThunk(
  "expenses/update",
  async ({ workspaceId, expenseId, updates }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(
        `/workspaces/${workspaceId}/expenses/${expenseId}`,
        updates,
      );
      return data.expense;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Update expense failed.",
      );
    }
  },
);

export const deleteExpense = createAsyncThunk(
  "expenses/delete",
  async ({ workspaceId, expenseId }, { rejectWithValue }) => {
    try {
      await api.delete(`/workspaces/${workspaceId}/expenses/${expenseId}`);
      return expenseId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Delete expense failed.",
      );
    }
  },
);

const expenseSlice = createSlice({
  name: "expenses",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearExpenseError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      //Fetch expenses
      .addCase(fetchExpenses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExpenses.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchExpenses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //Create Expense
      .addCase(createExpense.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createExpense.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createExpense.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Update expense
      .addCase(updateExpense.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateExpense.fulfilled, (state, action) => {
        state.saving = false;
        const updateId = getDocId(action.payload);
        const idx = state.items.findIndex((e) => getDocId(e) === updateId);
        if (idx !== -1) {
          state.items[idx] = action.payload;
        }
      })
      .addCase(updateExpense.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Delete expense
      .addCase(deleteExpense.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteExpense.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter(
          (e) => getDocId(e) !== String(action.payload),
        );
      })
      .addCase(deleteExpense.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Clear expenses when switching workspaces or logging out
      .addCase(setActiveWorkspace, (state) => {
        state.items = [];
        state.loading = false;
        state.error = null;
      })
      .addCase(logout, (state) => {
        state.items = [];
        state.loading = false;
        state.saving = false;
        state.error = null;
      });
  },
});

export const { clearExpenseError } = expenseSlice.actions;
export default expenseSlice.reducer;
