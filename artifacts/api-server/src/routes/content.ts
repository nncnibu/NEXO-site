import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID, createHash } from "crypto";
import {
  db,
  contentTable,
  usersTable,
  comicPagesTable,
  likesTable,
} from "@workspace/db";
import { eq, and, sql, desc, ilike, or } from "drizzle-orm";
import { CreateContentBody } from "@workspace/api-zod";
import { ensureUser, requireUserId, getOptionalUserId, strParam } from "../lib/auth";

const router: IRouter = Router();

const VALID_TYPES = new Set(["audio", "short", "long", "comic"]);

function listSelect() {
  return {
    content: contentTable,
    owner: usersTable,
    likeCount: sql<number>`(select count(*)::int from likes where likes.content_id = ${contentTable.id})`,
    commentCount: sql<number>`(select count(*)::int from comments where comments.content_id = ${contentTable.id})`,
  };
}

function mapRow(r: {
  content: typeof contentTable.$inferSelect;
  owner: typeof usersTable.$inferSelect;
  likeCount: number;
  commentCount: number;
}) {
  return {
    id: r.content.id,
    ownerId: r.content.ownerId,
    ownerUsername: r.owner.username,
    ownerAvatarUrl: r.owner.avatarUrl,
    ownerVerified: r.owner.verified,
    type: r.content.type,
    title: r.content.title,
    description: r.content.description,
    category: r.content.category,
    thumbnailPath: r.content.thumbnailPath,
    mediaPath: r.content.mediaPath,
    durationSec: r.content.durationSec,
    ageRestricted: r.content.ageRestricted,
    likeCount: r.likeCount ?? 0,
    commentCount: r.commentCount ?? 0,
    viewCount: r.content.viewCount,
    createdAt: r.content.createdAt.toISOString(),
  };
}

router.get("/content", async (req: Request, res: Response) => {
  const type = typeof req.query.type === "string" ? req.query.type : undefined;
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const q = typeof req.query.q === "string" ? req.query.q.trim() : undefined;
  const ownerId = typeof req.query.ownerId === "string" ? req.query.ownerId : undefined;
  const limit = Math.min(parseInt(String(req.query.limit ?? "50"), 10) || 50, 200);

  const conditions = [];
  if (type && VALID_TYPES.has(type)) conditions.push(eq(contentTable.type, type));
  if (category) conditions.push(eq(contentTable.category, category));
  if (ownerId) conditions.push(eq(contentTable.ownerId, ownerId));
  if (q && q.length > 0) {
    const like = `%${q}%`;
    conditions.push(
      or(
        ilike(contentTable.title, like),
        ilike(contentTable.description, like),
        ilike(contentTable.category, like),
      )!,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const rows = await db
    .select(listSelect())
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
    .where(where as never)
    .orderBy(desc(contentTable.createdAt))
    .limit(limit);

  res.json(rows.map(mapRow));
});

router.post("/content", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);

  const parsed = CreateContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  if (!VALID_TYPES.has(data.type)) {
    res.status(400).json({ error: "Invalid type" });
    return;
  }

  const dedupeSource = `${data.type}|${data.title.trim().toLowerCase()}|${data.mediaPath ?? ""}`;
  const dedupeKey = createHash("sha1").update(dedupeSource).digest("hex");

  const existing = await db
    .select()
    .from(contentTable)
    .where(and(eq(contentTable.ownerId, userId), eq(contentTable.dedupeKey, dedupeKey)))
    .limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "Duplicate upload" });
    return;
  }

  const id = randomUUID();
  const [inserted] = await db
    .insert(contentTable)
    .values({
      id,
      ownerId: userId,
      type: data.type,
      title: data.title,
      description: data.description ?? null,
      category: data.category,
      thumbnailPath: data.thumbnailPath ?? null,
      mediaPath: data.mediaPath ?? null,
      durationSec: data.durationSec ?? null,
      ageRestricted: data.ageRestricted,
      dedupeKey,
    })
    .returning();

  if (data.comicPages && data.comicPages.length > 0) {
    await db.insert(comicPagesTable).values(
      data.comicPages.map((p) => ({
        contentId: id,
        page: p.page,
        imagePath: p.imagePath,
      })),
    );
  }

  const [owner] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  res.status(201).json(
    mapRow({
      content: inserted,
      owner: owner!,
      likeCount: 0,
      commentCount: 0,
    }),
  );
});

router.get("/content/trending", async (_req: Request, res: Response) => {
  const rows = await db
    .select(listSelect())
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
    .orderBy(
      desc(
        sql`(select count(*) from likes where likes.content_id = ${contentTable.id}) + ${contentTable.viewCount} * 0.1`,
      ),
    )
    .limit(20);
  res.json(rows.map(mapRow));
});

router.get("/content/recent", async (_req: Request, res: Response) => {
  const rows = await db
    .select(listSelect())
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
    .orderBy(desc(contentTable.createdAt))
    .limit(30);
  res.json(rows.map(mapRow));
});

router.get("/content/feed/short", async (_req: Request, res: Response) => {
  const rows = await db
    .select(listSelect())
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
    .where(eq(contentTable.type, "short"))
    .orderBy(desc(contentTable.createdAt))
    .limit(40);
  res.json(rows.map(mapRow));
});

router.get("/content/category-counts", async (_req: Request, res: Response) => {
  const counts = await db
    .select({
      type: contentTable.type,
      c: sql<number>`count(*)::int`,
    })
    .from(contentTable)
    .groupBy(contentTable.type);

  const result = { audio: 0, short: 0, long: 0, comic: 0 };
  for (const row of counts) {
    if (row.type in result) {
      (result as Record<string, number>)[row.type] = row.c ?? 0;
    }
  }
  res.json(result);
});

router.get("/content/:id", async (req: Request, res: Response) => {
  const id = strParam(req.params.id);
  const rows = await db
    .select(listSelect())
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
    .where(eq(contentTable.id, id))
    .limit(1);
  if (rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  await db
    .update(contentTable)
    .set({ viewCount: sql`${contentTable.viewCount} + 1` })
    .where(eq(contentTable.id, id));

  const base = mapRow(rows[0]);
  const pages = await db
    .select()
    .from(comicPagesTable)
    .where(eq(comicPagesTable.contentId, id))
    .orderBy(comicPagesTable.page);

  const userId = getOptionalUserId(req);
  let liked = false;
  if (userId) {
    const lr = await db
      .select()
      .from(likesTable)
      .where(and(eq(likesTable.userId, userId), eq(likesTable.contentId, id)))
      .limit(1);
    liked = lr.length > 0;
  }

  res.json({
    ...base,
    comicPages: pages.map((p) => ({ page: p.page, imagePath: p.imagePath })),
    liked,
  });
});

router.delete("/content/:id", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  const rows = await db.select().from(contentTable).where(eq(contentTable.id, strParam(req.params.id))).limit(1);
  if (rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (rows[0].ownerId !== userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(contentTable).where(eq(contentTable.id, strParam(req.params.id)));
  res.status(204).end();
});

export default router;
