import { configureStore } from '@reduxjs/toolkit'
import financialAgentReducer from './financialAgentSlice'

export const store = configureStore({
  reducer: {
    financialAgent: financialAgentReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
