import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  email: text("email"),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  age: integer("age"),
  ageVerified: boolean("age_verified").notNull().default(false),
  watchTimePrivate: boolean("watch_time_private").notNull().default(true),
  role: text("role", { enum: ["owner", "admin", "user"] })
    .notNull()
    .default("user"),
  verified: boolean("verified").notNull().default(false),
  banned: boolean("banned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type UserRole = "owner" | "admin" | "user";

export type UserRow = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
