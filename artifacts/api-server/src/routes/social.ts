import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID } from "crypto";
import { db, likesTable, commentsTable, usersTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { AddCommentBody } from "@workspace/api-zod";
import { ensureUser, requireUserId, strParam } from "../lib/auth";

const router: IRouter = Router();

router.post("/content/:id/like", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);
  const id = strParam(req.params.id);

  await db
    .insert(likesTable)
    .values({ userId, contentId: id })
    .onConflictDoNothing();

  const [c] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(likesTable)
    .where(eq(likesTable.contentId, id));
  res.json({ liked: true, likeCount: c?.c ?? 0 });
});

router.delete("/content/:id/like", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  const id = strParam(req.params.id);
  await db
    .delete(likesTable)
    .where(and(eq(likesTable.userId, userId), eq(likesTable.contentId, id)));
  const [c] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(likesTable)
    .where(eq(likesTable.contentId, id));
  res.json({ liked: false, likeCount: c?.c ?? 0 });
});

router.get("/content/:id/comments", async (req: Request, res: Response) => {
  const id = strParam(req.params.id);
  const rows = await db
    .select({
      comment: commentsTable,
      user: usersTable,
    })
    .from(commentsTable)
    .innerJoin(usersTable, eq(usersTable.id, commentsTable.userId))
    .where(eq(commentsTable.contentId, id))
    .orderBy(desc(commentsTable.createdAt))
    .limit(200);

  res.json(
    rows.map((r) => ({
      id: r.comment.id,
      contentId: r.comment.contentId,
      userId: r.comment.userId,
      username: r.user.username,
      avatarUrl: r.user.avatarUrl,
      verified: r.user.verified,
      body: r.comment.body,
      createdAt: r.comment.createdAt.toISOString(),
    })),
  );
});

router.post("/content/:id/comments", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);
  const id = strParam(req.params.id);
  const parsed = AddCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const cid = randomUUID();
  const [inserted] = await db
    .insert(commentsTable)
    .values({ id: cid, contentId: id, userId, body: parsed.data.body })
    .returning();
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  res.status(201).json({
    id: inserted.id,
    contentId: inserted.contentId,
    userId: inserted.userId,
    username: user!.username,
    avatarUrl: user!.avatarUrl,
    verified: user!.verified,
    body: inserted.body,
    createdAt: inserted.createdAt.toISOString(),
  });
});

export default router;
