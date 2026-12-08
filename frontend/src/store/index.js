import { configureStore, createSlice } from '@reduxjs/toolkit'
import auth from './authSlice'

let toastId = 0

const toastSlice = createSlice({
  name: 'toasts',
  initialState: [],
  reducers: {
    pushToast: {
      reducer: (state, action) => {
        state.push(action.payload)
      },
      prepare: (message, tone = 'info') => ({ payload: { id: ++toastId, message, tone } }),
    },
    dismissToast: (state, action) => state.filter((t) => t.id !== action.payload),
  },
})

/** Remembers the last search so "back to results" and the header search keep context. */
const searchSlice = createSlice({
  name: 'search',
  initialState: { from: '', to: '', date: '', passengers: 1 },
  reducers: {
    setSearch: (state, action) => ({ ...state, ...action.payload }),
  },
})

export const { pushToast, dismissToast } = toastSlice.actions
export const { setSearch } = searchSlice.actions

export const store = configureStore({
  reducer: { auth, toasts: toastSlice.reducer, search: searchSlice.reducer },
})

export function toast(message, tone) {
  const action = store.dispatch(pushToast(message, tone))
  setTimeout(() => store.dispatch(dismissToast(action.payload.id)), 4500)
}
