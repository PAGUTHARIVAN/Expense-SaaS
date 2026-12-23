import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios.js";
import { logout } from "../auth/authSlice.js";
import { setActiveWorkspace } from "../workspaces/workspaceSlice.js";

export const fetchMonthlyAnalytics = createAsyncThunk(
  "analytics/fetchMonthly",
  async ({ workspaceId, month, year } = {}, { rejectWithValue }) => {
    try {
      const params = {};
      if (month && year) {
        params.month = month;
        params.year = year;
      }

      const { data } = await api.get(`/workspaces/${workspaceId}/analytics`, {
        params,
      });
      return data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Fetch analytics failed.",
      );
    }
  },
);

const analyticsSlice = createSlice({
  name: "analytics",
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearAnalyticsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMonthlyAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMonthlyAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchMonthlyAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(logout, (state) => {
        state.data = null;
        state.loading = false;
        state.error = null;
      })
      .addCase(setActiveWorkspace, (state) => {
        state.data = null;
        state.loading = false;
        state.error = null;
      });
  },
});

export const { clearAnalyticsError } = analyticsSlice.actions;
export default analyticsSlice.reducer;
