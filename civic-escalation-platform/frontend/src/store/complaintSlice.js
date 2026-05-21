import { createSlice } from '@reduxjs/toolkit'

const complaintSlice = createSlice({
  name: 'complaint',
  initialState: {
    complaints: [],
    loading:    false,
    error:      null,
  },
  reducers: {
    setComplaints: (state, action) => {
      state.complaints = action.payload
    },
    setLoading: (state, action) => {
      state.loading = action.payload
    },
    setError: (state, action) => {
      state.error = action.payload
    },
    addComplaint: (state, action) => {
      state.complaints.unshift(action.payload)
    },
  },
})

export const { setComplaints, setLoading, setError, addComplaint } = complaintSlice.actions
export default complaintSlice.reducer