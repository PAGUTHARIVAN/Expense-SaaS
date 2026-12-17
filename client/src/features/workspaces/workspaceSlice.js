import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios.js";
import { logout } from "../auth/authSlice.js";

//STORAGE_KEY
const STORAGE_KEY = "activeWorkspaceId";

//Normalizes Mongoose _id / id into a plain string for safe comparisons
export const getDocId = (doc) => String(doc?._id || doc?.id || "");

//Helper for updateWorkspace, addMember, and removeMember
const replaceWorkspace = (state, updated) => {
  const updateId = getDocId(updated);
  const idx = state.items.findIndex((w) => getDocId(w) === updateId);
  if (idx !== -1) {
    state.items[idx] = updateId;
  }
};

//1. Async Thunks
export const fetchWorkspaces = createAsyncThunk(
  "workspaces/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/workspaces");
      return data.workspaces;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Fetch workspaces failed",
      );
    }
  },
);

export const createWorkspace = createAsyncThunk(
  "workspaces/create",
  async ({ name }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/workspaces", { name });
      return data.workspace;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Create workspace failed",
      );
    }
  },
);

export const updateWorkspace = createAsyncThunk(
  "workspaces/update",
  async ({ workspaceId, name }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/workspaces/${workspaceId}`, { name });
      return data.workspace;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Update workspace failed",
      );
    }
  },
);

export const addMember = createAsyncThunk(
  "workspaces/addMember",
  async ({ workspaceId, email, role }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/workspaces/${workspaceId}/members`, {
        email,
        role,
      });
      return data.workspace;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || "Add member failed");
    }
  },
);

export const removeMember = createAsyncThunk(
  "workspaces/removeMember",
  async ({ workspaceId, userId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(
        `/workspaces/${workspaceId}/members/${userId}`,
      );
      return data.workspace;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error || "Remove member failed",
      );
    }
  },
);

//2. Intitial State
const initialState = {
  items: [],
  activeWorkspaceId: localStorage.getItem(STORAGE_KEY) || null,
  loading: false,
  saving: false,
  error: null,
};

//3. Slice
const workspaceSlice = createSlice({
  name: "workspaces",
  initialState,
  reducers: {
    setActiveWorkspace(state, action) {
      state.activeWorkspaceId = action.payload;
      if (action.payload) {
        localStorage.setItem(STORAGE_KEY, action.payload);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      state.error = null;
    },
    clearWorkspaceError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      //Fetch all
      .addCase(fetchWorkspaces.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWorkspaces.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;

        const exists = action.payload.some(
          (w) => getDocId(w) === state.activeWorkspaceId,
        );
        if (!exists) {
          const fallbackId = action.payload.length
            ? getDocId(action.payload[0])
            : null;
          state.activeWorkspaceId = fallbackId;
          if (fallbackId) {
            localStorage.setItem(STORAGE_KEY, fallbackId);
          } else {
            localStorage.removeItem(STORAGE_KEY);
          }
        }
      })
      .addCase(fetchWorkspaces.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //Create
      .addCase(createWorkspace.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createWorkspace.fulfilled, (state, action) => {
        state.saving = false;
        state.items.push(action.payload);
        const newId = getDocId(action.payload);
        state.activeWorkspaceId = newId;
        localStorage.setItem(STORAGE_KEY, newId);
      })
      .addCase(createWorkspace.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Update
      .addCase(updateWorkspace.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateWorkspace.fulfilled, (state, action) => {
        state.saving = false;
        replaceWorkspace(state, action.payload);
      })
      .addCase(updateWorkspace.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      .addCase(addMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(addMember.fulfilled, (state, action) => {
        state.saving = false;
        replaceWorkspace(state, action.payload);
      })
      .addCase(addMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      //Remove member
      .addCase(removeMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(removeMember.fulfilled, (state, action) => {
        state.saving = false;
        replaceWorkspace(state, action.payload);
      })
      .addCase(removeMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      // Clean up on logout
      .addCase(logout, (state) => {
        localStorage.removeItem(STORAGE_KEY);
        state.items = [];
        state.activeWorkspaceId = null;
        state.loading = false;
        state.saving = false;
        state.error = null;
      });
  },
});

export const { setActiveWorkspace, clearWorkspaceError } =
  workspaceSlice.actions;
export default workspaceSlice.reducer;
