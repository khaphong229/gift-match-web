import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { adminBillingReducer } from '@/features/admin-billing/slices/adminBillingSlice';
import { authReducer } from '@/features/auth/slices/authSlice';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import { calendarReducer } from '@/features/calendar/slices/calendarSlice';
import { catalogReducer } from '@/features/catalog/slices/catalogSlice';
import { counterReducer } from '@/features/counter/slices/counterSlice';
import { matchingReducer } from '@/features/matching/slices/matchingSlice';
import { notificationReducer } from '@/features/notification/slices/notificationSlice';
import { recipientReducer } from '@/features/recipient/slices/recipientSlice';
import { earnMediaReducer } from '@/features/wallet/slices/earnMediaSlice';
import { luckySpinReducer } from '@/features/wallet/slices/luckySpinSlice';
import { referralVoucherReducer } from '@/features/wallet/slices/referralVoucherSlice';
import { walletReducer } from '@/features/wallet/slices/walletSlice';
import { withdrawalReducer } from '@/features/wallet/slices/withdrawalSlice';

const rootReducer = combineReducers({
  auth: authReducer,
  billing: billingReducer,
  calendar: calendarReducer,
  catalog: catalogReducer,
  counter: counterReducer,
  recipient: recipientReducer,
  matching: matchingReducer,
  notification: notificationReducer,
  wallet: walletReducer,
  luckySpin: luckySpinReducer,
  earnMedia: earnMediaReducer,
  referralVoucher: referralVoucherReducer,
  withdrawal: withdrawalReducer,
  adminBilling: adminBillingReducer,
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
