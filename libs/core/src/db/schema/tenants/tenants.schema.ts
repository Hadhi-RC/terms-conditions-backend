import { boolean, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const tenants = pgTable('tenants', {
  id: varchar('id', { length: 26 }).primaryKey(),
  accountId: varchar('account_id', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  legalName: text('legal_name'),
  type: text('type'),
  address: text('address'),
  logoPath: varchar('logo_path', { length: 500 }),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
