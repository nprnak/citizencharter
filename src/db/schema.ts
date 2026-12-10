import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('citizen'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  labelNe: text('label_ne').notNull(),
  labelEn: text('label_en').notNull(),
  descriptionNe: text('description_ne').notNull(),
  descriptionEn: text('description_en').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const charterServices = pgTable('charter_services', {
  id: serial('id').primaryKey(),
  sn: integer('sn').notNull().unique(),
  slug: text('slug').notNull().unique(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  titleNe: text('title_ne').notNull(),
  titleEn: text('title_en').notNull(),
  summaryNe: text('summary_ne').notNull(),
  summaryEn: text('summary_en').notNull(),
  feeNe: text('fee_ne').notNull(),
  feeEn: text('fee_en').notNull(),
  isFree: boolean('is_free').notNull().default(false),
  valuationRatePerThousand: boolean('valuation_rate_per_thousand').notNull().default(false),
  timeNe: text('time_ne').notNull(),
  timeEn: text('time_en').notNull(),
  officerNe: text('officer_ne').notNull(),
  officerEn: text('officer_en').notNull(),
  onlinePortalUrl: text('online_portal_url'),
  keywords: jsonb('keywords').$type<string[]>().notNull().default([]),
  friendlyTipNe: text('friendly_tip_ne'),
  friendlyTipEn: text('friendly_tip_en'),
  isPublished: boolean('is_published').notNull().default(true),
  updatedByUserId: integer('updated_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceDocuments = pgTable('service_documents', {
  id: serial('id').primaryKey(),
  serviceId: integer('service_id')
    .notNull()
    .references(() => charterServices.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull().default(0),
  titleNe: text('title_ne').notNull(),
  titleEn: text('title_en').notNull(),
});

export const serviceFeeOptions = pgTable('service_fee_options', {
  id: serial('id').primaryKey(),
  serviceId: integer('service_id')
    .notNull()
    .references(() => charterServices.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull().default(0),
  labelNe: text('label_ne').notNull(),
  labelEn: text('label_en').notNull(),
  amountNe: text('amount_ne').notNull(),
  amountEn: text('amount_en').notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  targetSn: integer('target_sn'),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  updatedServices: many(charterServices),
  auditLogs: many(auditLogs),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  services: many(charterServices),
}));

export const charterServicesRelations = relations(charterServices, ({ one, many }) => ({
  category: one(categories, {
    fields: [charterServices.categoryId],
    references: [categories.id],
  }),
  updatedBy: one(users, {
    fields: [charterServices.updatedByUserId],
    references: [users.id],
  }),
  documents: many(serviceDocuments),
  feeOptions: many(serviceFeeOptions),
}));

export const serviceDocumentsRelations = relations(serviceDocuments, ({ one }) => ({
  service: one(charterServices, {
    fields: [serviceDocuments.serviceId],
    references: [charterServices.id],
  }),
}));

export const serviceFeeOptionsRelations = relations(serviceFeeOptions, ({ one }) => ({
  service: one(charterServices, {
    fields: [serviceFeeOptions.serviceId],
    references: [charterServices.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));
