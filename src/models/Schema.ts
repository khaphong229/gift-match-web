import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

// This file defines the structure of the GiftMatch database tables using Drizzle ORM (FRS §5.4).

export const counterSchema = pgTable('counter', {
  id: serial('id').primaryKey(),
  count: integer('count').default(0),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * M01: User accounts table (`users`).
 */
export const usersSchema = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  authProvider: text('auth_provider').notNull().default('google'),
  birthDate: text('birth_date'),
  birthTime: text('birth_time'),
  avatarUrl: text('avatar_url'),
  status: text('status').notNull().default('active'),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * M02: Recipient CRM profiles table (`recipients`).
 */
export const recipientsSchema = pgTable('recipients', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => usersSchema.id, { onDelete: 'cascade' }),
  nickname: text('nickname').notNull(),
  relationship: text('relationship').notNull(),
  gender: text('gender'),
  ageRange: text('age_range'),
  birthDate: text('birth_date'),
  isLunar: boolean('is_lunar').notNull().default(false),
  interests: jsonb('interests').$type<string[]>().notNull().default([]),
  avoid: jsonb('avoid').$type<string[]>().notNull().default([]),
  sizes: jsonb('sizes').$type<Record<string, string | number>>().notNull().default({}),
  budgetMin: integer('budget_min'),
  budgetMax: integer('budget_max'),
  notes: text('notes'),
  completeness: integer('completeness').notNull().default(25),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * M03: Gift catalog and affiliate products table (`products`).
 */
export const productsSchema = pgTable('products', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  images: jsonb('images').$type<string[]>().notNull().default([]),
  description: text('description'),
  price: integer('price').notNull(),
  originalPrice: integer('original_price'),
  affiliateUrl: text('affiliate_url').notNull().unique(),
  source: text('source').notNull(),
  status: text('status').notNull().default('selling'),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  meaningStatement: text('meaning_statement'),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * M06: Important occasions and reminder schedules table (`events`).
 */
export const eventsSchema = pgTable('events', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => usersSchema.id, { onDelete: 'cascade' }),
  recipientId: uuid('recipient_id')
    .notNull()
    .references(() => recipientsSchema.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  title: text('title').notNull(),
  date: text('date').notNull(),
  isLunar: boolean('is_lunar').notNull().default(false),
  repeatYearly: boolean('repeat_yearly').notNull().default(true),
  remindOffsets: jsonb('remind_offsets').$type<number[]>().notNull().default([7, 3, 1]),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * M08: Personal wishlist items table (`wishlist_items`).
 */
export const wishlistItemsSchema = pgTable('wishlist_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => usersSchema.id, { onDelete: 'cascade' }),
  productId: uuid('product_id')
    .notNull()
    .references(() => productsSchema.id, { onDelete: 'cascade' }),
  recipientId: uuid('recipient_id').references(() => recipientsSchema.id, {
    onDelete: 'set null',
  }),
  savedPrice: integer('saved_price').notNull().default(0),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * M10: Immutable Gift Coin transaction ledger table (`coin_ledger`).
 */
export const coinLedgerSchema = pgTable('coin_ledger', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => usersSchema.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  reason: text('reason').notNull(),
  refType: text('ref_type').notNull(),
  refId: text('ref_id'),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});
