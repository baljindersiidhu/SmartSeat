import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api, { errorMessage } from '../api/client'

function load() {
  try {
    return {
      token: localStorage.getItem('ss_token'),
      user: JSON.parse(localStorage.getItem('ss_user') || 'null'),
    }
  } catch {
    return { token: null, user: null }
  }
}

function persist({ token, user }) {
  try {
    localStorage.setItem('ss_token', token)
    localStorage.setItem('ss_user', JSON.stringify(user))
  } catch {
    /* storage unavailable: session lasts until reload */
  }
}

export const login = createAsyncThunk('auth/login', async (body, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', body)
    return data
  } catch (e) {
    return rejectWithValue(errorMessage(e))
  }
})

export const register = createAsyncThunk('auth/register', async (body, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', body)
    return data
  } catch (e) {
    return rejectWithValue(errorMessage(e))
  }
})

export const refreshMe = createAsyncThunk('auth/me', async () => {
  const { data } = await api.get('/auth/me')
  return data
})

const initial = load()

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: initial.token, user: initial.user, loading: false, error: null },
  reducers: {
    logout(state) {
      state.token = null
      state.user = null
      try {
        localStorage.removeItem('ss_token')
        localStorage.removeItem('ss_user')
      } catch {
        /* ignore */
      }
    },
    clearError(state) {
      state.error = null
    },
  },
  extraReducers: (b) => {
    const pending = (s) => {
      s.loading = true
      s.error = null
    }
    const done = (s, a) => {
      s.loading = false
      s.token = a.payload.token
      s.user = a.payload.user
      persist(a.payload)
    }
    const failed = (s, a) => {
      s.loading = false
      s.error = a.payload
    }
    b.addCase(login.pending, pending).addCase(login.fulfilled, done).addCase(login.rejected, failed)
    b.addCase(register.pending, pending).addCase(register.fulfilled, done).addCase(register.rejected, failed)
    b.addCase(refreshMe.fulfilled, (s, a) => {
      s.user = a.payload
      try {
        localStorage.setItem('ss_user', JSON.stringify(a.payload))
      } catch {
        /* ignore */
      }
    })
  },
})

export const { logout, clearError } = authSlice.actions
export default authSlice.reducer
