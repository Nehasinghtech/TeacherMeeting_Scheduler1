import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface MeetingState {
  _id: string;
  title: string;
  description?: string;
  type: string;
  organizer: any;
  participants: any[];
  startTime: string;
  endTime: string;
  googleMeetLink?: string;
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  notes?: string;
}

interface MeetingsState {
  list: MeetingState[];
  loading: boolean;
  error: string | null;
}

const initialState: MeetingsState = {
  list: [],
  loading: false,
  error: null,
};

const meetingsSlice = createSlice({
  name: 'meetings',
  initialState,
  reducers: {
    fetchStart(state) {
      state.loading = true;
      state.error = null;
    },
    fetchSuccess(state, action: PayloadAction<MeetingState[]>) {
      state.list = action.payload;
      state.loading = false;
      state.error = null;
    },
    fetchFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },
    addMeeting(state, action: PayloadAction<MeetingState>) {
      state.list.push(action.payload);
      state.list.sort(
        (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
    },
    updateMeetingInList(state, action: PayloadAction<MeetingState>) {
      const index = state.list.findIndex((m) => m._id === action.payload._id);
      if (index !== -1) {
        state.list[index] = action.payload;
      }
    },
  },
});

export const { fetchStart, fetchSuccess, fetchFailure, addMeeting, updateMeetingInList } = meetingsSlice.actions;
export default meetingsSlice.reducer;
