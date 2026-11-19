import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { authReducer } from '@/features/auth/slices/authSlice';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import { counterReducer } from '@/features/counter/slices/counterSlice';
import { matchingReducer } from '@/features/matching/slices/matchingSlice';
import { recipientReducer } from '@/features/recipient/slices/recipientSlice';

const rootReducer = combineReducers({
  auth: authReducer,
  billing: billingReducer,
  counter: counterReducer,
  // Đăng ký reducer của feature recipient vào store toàn cục
  recipient: recipientReducer,
  // Đăng ký reducer của feature matching vào store toàn cục
  matching: matchingReducer,
});

/**
 * Creates a configured Redux store instance.
 *
 * @returns Fresh Redux store instance.
 */
export const makeStore = () =>
  configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
  });

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
