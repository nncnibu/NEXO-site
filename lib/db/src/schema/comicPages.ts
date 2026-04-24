import { pgTable, text, integer, index } from "drizzle-orm/pg-core";
import { contentTable } from "./content";

export const comicPagesTable = pgTable(
  "comic_pages",
  {
    contentId: text("content_id")
      .notNull()
      .references(() => contentTable.id, { onDelete: "cascade" }),
    page: integer("page").notNull(),
    imagePath: text("image_path").notNull(),
  },
  (t) => [index("comic_pages_content_idx").on(t.contentId, t.page)],
);

export type ComicPageRow = typeof comicPagesTable.$inferSelect;
