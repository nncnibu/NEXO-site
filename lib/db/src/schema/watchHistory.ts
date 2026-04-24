import {
  pgTable,
  text,
  timestamp,
  integer,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { contentTable } from "./content";

export const watchHistoryTable = pgTable(
  "watch_history",
  {
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    contentId: text("content_id")
      .notNull()
      .references(() => contentTable.id, { onDelete: "cascade" }),
    positionSec: integer("position_sec").notNull().default(0),
    durationSec: integer("duration_sec"),
    totalWatchedSec: integer("total_watched_sec").notNull().default(0),
    lastWatchedAt: timestamp("last_watched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.contentId] }),
    index("watch_user_idx").on(t.userId, t.lastWatchedAt),
  ],
);

export type WatchRow = typeof watchHistoryTable.$inferSelect;
