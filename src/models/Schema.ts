/**
 * Type definitions representing the core entities of GiftMatch for Frontend usage.
 */

export type Counter = {
  id: number;
  count: number;
  updatedAt: string;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  authProvider: string;
  birthDate?: string;
  birthTime?: string;
  avatarUrl?: string;
  status: string;
  updatedAt: string;
  createdAt: string;
};

export type Recipient = {
  id: string;
  userId: string;
  nickname: string;
  relationship: string;
  gender?: string;
  ageRange?: string;
  birthDate?: string;
  isLunar: boolean;
  interests: string[];
  avoid: string[];
  sizes: Record<string, string | number>;
  budgetMin?: number;
  budgetMax?: number;
  notes?: string;
  completeness: number;
  updatedAt: string;
  createdAt: string;
};

export type Product = {
  id: string;
  code: string;
  name: string;
  images: string[];
  description?: string;
  price: number;
  originalPrice?: number;
  affiliateUrl: string;
  source: string;
  status: string;
  tags: string[];
  meaningStatement?: string;
  updatedAt: string;
  createdAt: string;
};

export type EventOccasion = {
  id: string;
  userId: string;
  recipientId: string;
  type: string;
  title: string;
  date: string;
  isLunar: boolean;
  repeatYearly: boolean;
  remindOffsets: number[];
  updatedAt: string;
  createdAt: string;
};

export type WishlistItem = {
  id: string;
  userId: string;
  productId: string;
  recipientId?: string;
  savedPrice: number;
  createdAt: string;
};

export type CoinLedger = {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  refType: string;
  refId?: string;
  idempotencyKey: string;
  createdAt: string;
};
