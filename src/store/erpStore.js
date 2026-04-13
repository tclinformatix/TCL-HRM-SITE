import { configureStore } from '@reduxjs/toolkit'
import { erpApi } from './erpApi'

export const erpStore = configureStore({
  reducer: {
    [erpApi.reducerPath]: erpApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(erpApi.middleware),
})
