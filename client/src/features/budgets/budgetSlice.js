import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios.js";
import { logout } from "../auth/authSlice.js";
import { getDocId, setActiveWorkspace } from "../workspaces/workspaceSlice.js";

export const fetchBudgets = createAsyncThunk(
  "budgets/fetchAll",
  async ({ workspaceId, filters }, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/workspaces/${workspaceId}/budgets`, {
        params: filters,
      });
      return data.budgets;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Fetch budgets failed.",
      );
    }
  },
);

export const createBudget = createAsyncThunk(
  "budgets/create",
  async ({ workspaceId, budgetData }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(
        `/workspaces/${workspaceId}/budgets`,
        budgetData,
      );
      return data.budget;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Create budget failed.",
      );
    }
  },
);

export const updateBudget = createAsyncThunk(
  "budgets/update",
  async ({ workspaceId, budgetId, limit }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(
        `/workspaces/${workspaceId}/budgets/${budgetId}`,
        { limit },
      );
      return data.budget;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Update budget failed.",
      );
    }
  },
);

export const deleteBudget = createAsyncThunk(
  "budgets/delete",
  async ({ workspaceId, budgetId }, { rejectWithValue }) => {
    try {
      await api.delete(`/workspaces/${workspaceId}/budgets/${budgetId}`);
      return budgetId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Delete budget failed.",
      );
    }
  },
);

const budgetSlice = createSlice({
  name: "budgets",
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearBudgetError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      //Fetch budgets
      .addCase(fetchBudgets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBudgets.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchBudgets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //Create budget
      .addCase(createBudget.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createBudget.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createBudget.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Update budget
      .addCase(updateBudget.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateBudget.fulfilled, (state, action) => {
        state.saving = false;
        const updatedId = getDocId(action.payload);
        const idx = state.items.findIndex((b) => getDocId(b) === updatedId);
        if (idx !== -1) {
          state.items[idx] = action.payload;
        }
      })
      .addCase(updateBudget.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Delete budget
      .addCase(deleteBudget.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteBudget.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter(
          (b) => getDocId(b) !== String(action.payload),
        );
      })
      .addCase(deleteBudget.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Clear budgets when switching workspaces or logging out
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

export const { clearBudgetError } = budgetSlice.actions;
export default budgetSlice.reducer;
