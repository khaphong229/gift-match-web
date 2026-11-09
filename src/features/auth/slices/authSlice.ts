import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { AuthNotification, AuthState, AuthUser } from '../types';

export const defaultMockUser: AuthUser = {
  id: 'usr_mock_01',
  name: 'Nguyễn An',
  email: 'nguyenan@giftmatch.vn',
  initials: 'NA',
  coinBalance: 1250,
  role: 'user',
  tier: 'Thành viên Thân thiết',
  notificationsCount: 3,
};

const defaultMockNotifications: AuthNotification[] = [
  {
    id: 'notif-1',
    title: 'Sinh nhật Mẹ yêu sắp tới',
    message: 'Còn 5 ngày nữa, GiGi đã chuẩn bị sẵn 3 gợi ý quà tặng sức khỏe phù hợp.',
    createdAt: '10 phút trước',
    isRead: false,
    type: 'reminder',
  },
  {
    id: 'notif-2',
    title: 'Điểm danh hàng ngày',
    message: 'Bạn đã nhận thành công +50 xu may mắn vào ví quà tặng.',
    createdAt: '2 giờ trước',
    isRead: false,
    type: 'coin',
  },
  {
    id: 'notif-3',
    title: 'Gợi ý quà tặng mới',
    message: 'GiGi vừa tìm thấy 5 set quà độc đáo cho dịp Kỷ niệm 2 năm.',
    createdAt: '1 ngày trước',
    isRead: false,
    type: 'gift',
  },
];

const initialState: AuthState = {
  user: defaultMockUser,
  isAuthenticated: true, // Mặc định giả lập đã đăng nhập thành công cho toàn team code
  isDevMock: true,
  notifications: defaultMockNotifications,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginAsMockUser: (state) => {
      state.isAuthenticated = true;
      state.user = defaultMockUser;
      state.isDevMock = true;
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
    },
    toggleMockAuth: (state) => {
      if (state.isAuthenticated) {
        state.isAuthenticated = false;
        state.user = null;
      } else {
        state.isAuthenticated = true;
        state.user = defaultMockUser;
      }
    },
    updateCoinBalance: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.coinBalance = action.payload;
      }
    },
    addCoins: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.coinBalance += action.payload;
      }
    },
    markAllNotificationsAsRead: (state) => {
      for (const item of state.notifications) {
        item.isRead = true;
      }
      if (state.user) {
        state.user.notificationsCount = 0;
      }
    },
  },
});

export const {
  loginAsMockUser,
  logout,
  toggleMockAuth,
  updateCoinBalance,
  addCoins,
  markAllNotificationsAsRead,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
