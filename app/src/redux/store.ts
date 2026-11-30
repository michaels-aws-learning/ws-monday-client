import { configureStore } from "@reduxjs/toolkit";
import { brokerApi } from "./api/broker-api";
import { marketDataApi } from "./api/market-data-api";

export const store = configureStore({
  reducer: {
    [brokerApi.reducerPath]: brokerApi.reducer,
    [marketDataApi.reducerPath]: marketDataApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(brokerApi.middleware, marketDataApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
