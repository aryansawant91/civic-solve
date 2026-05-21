import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  user:        JSON.parse(localStorage.getItem('user')) || null,
  accessToken: localStorage.getItem('accessToken') || null,
  refreshToken:localStorage.getItem('refreshToken') || null,
  isAuthenticated: !!localStorage.getItem('accessToken'),
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, tokens } = action.payload
      state.user             = user
      state.accessToken      = tokens.access
      state.refreshToken     = tokens.refresh
      state.isAuthenticated  = true
      localStorage.setItem('user',         JSON.stringify(user))
      localStorage.setItem('accessToken',  tokens.access)
      localStorage.setItem('refreshToken', tokens.refresh)
    },
    logout: (state) => {
      state.user             = null
      state.accessToken      = null
      state.refreshToken     = null
      state.isAuthenticated  = false
      localStorage.removeItem('user')
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    },
  },
})

export const { setCredentials, logout } = authSlice.actions
export default authSlice.reducer