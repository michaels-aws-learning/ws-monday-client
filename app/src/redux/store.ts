import { configureStore } from "@reduxjs/toolkit";
import { brokerApi } from "./api/broker-api";

export const store = configureStore({
  reducer: {
    [brokerApi.reducerPath]: brokerApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(brokerApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;