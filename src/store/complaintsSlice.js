import {
  createSlice,
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
} from '@reduxjs/toolkit';
import { complaintService, officerService } from '../services';

/**
 * Normalized entity adapter stores complaints as:
 * { ids: ['1021', '1022', ...], entities: { '1021': {...}, '1022': {...} } }
 * This gives O(1) lookup by ID and clean immutable updates.
 */
const complaintsAdapter = createEntityAdapter({
  selectId: (complaint) => String(complaint.id),
  sortComparer: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
});

export const fetchComplaints = createAsyncThunk(
  'complaints/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await complaintService.getAll();
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load complaints');
    }
  }
);

export const fetchOfficers = createAsyncThunk(
  'complaints/fetchOfficers',
  async (_, { rejectWithValue }) => {
    try {
      return await officerService.getAll();
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load officers');
    }
  }
);

export const createComplaint = createAsyncThunk(
  'complaints/create',
  async (payload, { rejectWithValue }) => {
    try {
      return await complaintService.create(payload);
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to create complaint');
    }
  }
);

export const updateComplaint = createAsyncThunk(
  'complaints/update',
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      return await complaintService.update(id, updates);
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update complaint');
    }
  }
);

export const deleteComplaint = createAsyncThunk(
  'complaints/delete',
  async (id, { rejectWithValue }) => {
    try {
      await complaintService.remove(id);
      return String(id);
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to delete complaint');
    }
  }
);

export const bulkUpdateComplaints = createAsyncThunk(
  'complaints/bulkUpdate',
  async ({ ids, updates, actorName = 'Administrator' }, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const updatedRecords = await Promise.all(
        ids.map((id) => {
          const existing = state.complaints.entities[String(id)];
          const historyEntry = {
            action: `Bulk update${updates.status ? ` → ${updates.status}` : ''}${
              updates.priority ? ` (Priority: ${updates.priority})` : ''
            }`,
            status: updates.status || existing?.status || 'Reported',
            by: actorName,
            at: new Date().toISOString(),
          };
          return complaintService.update(id, {
            ...updates,
            history: [...(existing?.history || []), historyEntry],
          });
        })
      );
      return updatedRecords;
    } catch (err) {
      return rejectWithValue(err.message || 'Bulk update failed');
    }
  }
);

const initialState = complaintsAdapter.getInitialState({
  officers: [],
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null,
  lastFetched: null,
});

const complaintsSlice = createSlice({
  name: 'complaints',
  initialState,
  reducers: {
    // Optimistic local update for immediate UI feedback (e.g. Kanban drag / upvote)
    complaintOptimisticallyUpdated(state, action) {
      const { id, changes } = action.payload;
      complaintsAdapter.updateOne(state, { id: String(id), changes });
    },
    clearComplaintsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchComplaints.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchComplaints.fulfilled, (state, action) => {
        state.status = 'succeeded';
        complaintsAdapter.setAll(state, action.payload);
        state.lastFetched = new Date().toISOString();
      })
      .addCase(fetchComplaints.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Failed to fetch complaints';
      })
      .addCase(fetchOfficers.fulfilled, (state, action) => {
        state.officers = action.payload;
      })
      .addCase(createComplaint.fulfilled, (state, action) => {
        complaintsAdapter.addOne(state, action.payload);
      })
      .addCase(updateComplaint.fulfilled, (state, action) => {
        complaintsAdapter.upsertOne(state, action.payload);
      })
      .addCase(deleteComplaint.fulfilled, (state, action) => {
        complaintsAdapter.removeOne(state, action.payload);
      })
      .addCase(bulkUpdateComplaints.fulfilled, (state, action) => {
        complaintsAdapter.upsertMany(state, action.payload);
      });
  },
});

export const { complaintOptimisticallyUpdated, clearComplaintsError } = complaintsSlice.actions;

// Normalized selectors
const adapterSelectors = complaintsAdapter.getSelectors((state) => state.complaints);

export const selectAllComplaints = adapterSelectors.selectAll;
export const selectComplaintById = adapterSelectors.selectById;
export const selectComplaintEntities = adapterSelectors.selectEntities;
export const selectComplaintsStatus = (state) => state.complaints.status;
export const selectComplaintsError = (state) => state.complaints.error;
export const selectOfficers = (state) => state.complaints.officers;

export const selectComplaintsByStatus = createSelector(
  [selectAllComplaints, (_, status) => status],
  (complaints, status) => complaints.filter((c) => c.status === status)
);

export const selectComplaintsByOfficer = createSelector(
  [selectAllComplaints, (_, officerId) => officerId],
  (complaints, officerId) =>
    officerId ? complaints.filter((c) => c.assignedOfficerId === officerId) : []
);

export const selectComplaintStats = createSelector([selectAllComplaints], (complaints) => {
  const total = complaints.length;
  const reported = complaints.filter((c) => c.status === 'Reported').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  return { total, reported, inProgress, resolved, resolutionRate };
});

export default complaintsSlice.reducer;
