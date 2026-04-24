import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const contentTable = pgTable(
  "content",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category").notNull(),
    thumbnailPath: text("thumbnail_path"),
    mediaPath: text("media_path"),
    durationSec: integer("duration_sec"),
    ageRestricted: boolean("age_restricted").notNull().default(false),
    viewCount: integer("view_count").notNull().default(0),
    dedupeKey: text("dedupe_key"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("content_owner_idx").on(t.ownerId),
    index("content_type_idx").on(t.type),
    index("content_category_idx").on(t.category),
    index("content_created_idx").on(t.createdAt),
    uniqueIndex("content_dedupe_idx").on(t.ownerId, t.dedupeKey),
  ],
);

export type ContentRow = typeof contentTable.$inferSelect;
export type InsertContent = typeof contentTable.$inferInsert;
