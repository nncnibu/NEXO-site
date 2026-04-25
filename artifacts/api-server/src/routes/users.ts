import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable, contentTable, followsTable, watchHistoryTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { UpdateMeBody } from "@workspace/api-zod";
import { ensureUser, requireUserId, getOptionalUserId, strParam } from "../lib/auth";

const router: IRouter = Router();

async function buildProfile(id: string) {
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);
  if (rows.length === 0) return null;
  const u = rows[0];

  const [followersCountRow] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followingId, id));
  const [followingCountRow] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followerId, id));
  const [uploadsRow] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(contentTable)
    .where(eq(contentTable.ownerId, id));

  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    age: u.age,
    followers: followersCountRow?.c ?? 0,
    following: followingCountRow?.c ?? 0,
    uploadCount: uploadsRow?.c ?? 0,
    role: u.role,
    verified: u.verified,
    banned: u.banned,
    email: u.email,
    createdAt: u.createdAt.toISOString(),
  };
}

export { buildProfile };

router.get("/me", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);
  const profile = await buildProfile(userId);
  if (!profile) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(profile);
});

router.patch("/me", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);

  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const data = parsed.data;
  const updates: Record<string, unknown> = {};
  if (data.username !== undefined && data.username !== null) updates.username = data.username;
  if (data.displayName !== undefined && data.displayName !== null) updates.displayName = data.displayName;
  if (data.bio !== undefined) updates.bio = data.bio;
  if (data.avatarUrl !== undefined) updates.avatarUrl = data.avatarUrl;
  if (data.age !== undefined) {
    updates.age = data.age;
    if (typeof data.age === "number") updates.ageVerified = data.age >= 18;
  }

  if (Object.keys(updates).length > 0) {
    try {
      await db.update(usersTable).set(updates).where(eq(usersTable.id, userId));
    } catch (err) {
      req.log.warn({ err }, "update me failed");
      res.status(409).json({ error: "Username already taken" });
      return;
    }
  }
  const profile = await buildProfile(userId);
  res.json(profile);
});

router.get("/me/watch-time", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  const [row] = await db
    .select({ s: sql<number>`coalesce(sum(${watchHistoryTable.totalWatchedSec}), 0)::int` })
    .from(watchHistoryTable)
    .where(eq(watchHistoryTable.userId, userId));
  const totalSeconds = row?.s ?? 0;
  res.json({
    totalSeconds,
    totalHours: Math.round((totalSeconds / 3600) * 100) / 100,
  });
});

router.get("/users/:id", async (req: Request, res: Response) => {
  const profile = await buildProfile(strParam(req.params.id));
  if (!profile) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(profile);
});

router.get("/users/:id/uploads", async (req: Request, res: Response) => {
  const ownerId = strParam(req.params.id);
  const rows = await db
    .select({
      content: contentTable,
      owner: usersTable,
      likeCount: sql<number>`(select count(*)::int from likes where likes.content_id = ${contentTable.id})`,
      commentCount: sql<number>`(select count(*)::int from comments where comments.content_id = ${contentTable.id})`,
    })
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
    .where(eq(contentTable.ownerId, ownerId))
    .orderBy(desc(contentTable.createdAt));

  res.json(
    rows.map((r) => ({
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
    })),
  );
});

router.post("/users/:id/follow", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);
  const target = strParam(req.params.id);
  if (target === userId) {
    res.status(400).json({ error: "Cannot follow yourself" });
    return;
  }
  await db
    .insert(followsTable)
    .values({ followerId: userId, followingId: target })
    .onConflictDoNothing();
  const [c] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followingId, target));
  res.json({ following: true, followers: c?.c ?? 0 });
});

router.delete("/users/:id/follow", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  const target = strParam(req.params.id);
  await db
    .delete(followsTable)
    .where(
      and(
        eq(followsTable.followerId, userId),
        eq(followsTable.followingId, target),
      ),
    );
  const [c] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followingId, target));
  res.json({ following: false, followers: c?.c ?? 0 });
});

router.get("/users/:id/follow-state", async (req: Request, res: Response) => {
  const target = strParam(req.params.id);
  const userId = getOptionalUserId(req);
  let following = false;
  if (userId) {
    const rows = await db
      .select()
      .from(followsTable)
      .where(
        and(
          eq(followsTable.followerId, userId),
          eq(followsTable.followingId, target),
        ),
      )
      .limit(1);
    following = rows.length > 0;
  }
  const [c] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followingId, target));
  res.json({ following, followers: c?.c ?? 0 });
});

export default router;
