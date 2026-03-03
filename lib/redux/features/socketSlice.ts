import { createSlice, PayloadAction } from '@reduxjs/toolkit';

/**
 * Minimal socket state — tracks connection lifecycle only.
 * Event data lives in component-local state via useWorkerEvent hooks,
 * not in Redux.
 */
interface SocketState {
  connected: boolean;
  tokenExpiresAt: number | null;
}

const initialState: SocketState = {
  connected: false,
  tokenExpiresAt: null,
};

export const socketSlice = createSlice({
  name: 'socket',
  initialState,
  reducers: {
    setConnected(state, action: PayloadAction<boolean>) {
      state.connected = action.payload;
    },
    setTokenExpiry(state, action: PayloadAction<number>) {
      state.tokenExpiresAt = action.payload;
    },
    resetSocket() {
      return initialState;
    },
  },
});

export const { setConnected, setTokenExpiry, resetSocket } = socketSlice.actions;
export default socketSlice.reducer;
