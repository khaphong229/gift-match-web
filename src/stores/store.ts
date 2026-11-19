import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { authReducer } from '@/features/auth/slices/authSlice';
import { calendarReducer } from '@/features/calendar/slices/calendarSlice';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import { counterReducer } from '@/features/counter/slices/counterSlice';
import { notificationReducer } from '@/features/notification/slices/notificationSlice';
import { recipientReducer } from '@/features/recipient/slices/recipientSlice';

const rootReducer = combineReducers({
  auth: authReducer,
  billing: billingReducer,
  counter: counterReducer,
  recipient: recipientReducer,
  calendar: calendarReducer,
  notification: notificationReducer,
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
