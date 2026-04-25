import { Router, type IRouter, type Request, type Response } from "express";
import {
  db,
  usersTable,
  contentTable,
  followsTable,
} from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";
import { requireAdmin, requireOwner, strParam } from "../lib/auth";
import { buildProfile } from "./users";

const router: IRouter = Router();

router.get("/admin/users", async (req: Request, res: Response) => {
  const me = await requireAdmin(req, res);
  if (!me) return;

  const rows = await db
    .select({
      user: usersTable,
      followers: sql<number>`(select count(*)::int from follows where follows.following_id = ${usersTable.id})`,
      following: sql<number>`(select count(*)::int from follows where follows.follower_id = ${usersTable.id})`,
      uploadCount: sql<number>`(select count(*)::int from content where content.owner_id = ${usersTable.id})`,
    })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt));

  res.json(
    rows.map((r) => ({
      id: r.user.id,
      username: r.user.username,
      displayName: r.user.displayName,
      avatarUrl: r.user.avatarUrl,
      bio: r.user.bio,
      age: r.user.age,
      followers: r.followers ?? 0,
      following: r.following ?? 0,
      uploadCount: r.uploadCount ?? 0,
      role: r.user.role,
      verified: r.user.verified,
      banned: r.user.banned,
      email: r.user.email,
      createdAt: r.user.createdAt.toISOString(),
    })),
  );
});

router.delete("/admin/users/:id", async (req: Request, res: Response) => {
  const me = await requireAdmin(req, res);
  if (!me) return;
  const targetId = strParam(req.params.id);

  const target = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, targetId))
    .limit(1);
  if (target.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (target[0].role === "owner") {
    res.status(403).json({ error: "Cannot remove the owner" });
    return;
  }
  if (targetId === me.id) {
    res.status(400).json({ error: "Cannot remove yourself" });
    return;
  }

  // Cascade: delete user's content, follows, then user
  await db.delete(contentTable).where(eq(contentTable.ownerId, targetId));
  await db.delete(followsTable).where(eq(followsTable.followerId, targetId));
  await db.delete(followsTable).where(eq(followsTable.followingId, targetId));
  await db.delete(usersTable).where(eq(usersTable.id, targetId));

  res.status(204).end();
});

router.post("/admin/users/:id/ban", async (req: Request, res: Response) => {
  const me = await requireAdmin(req, res);
  if (!me) return;
  const targetId = strParam(req.params.id);
  const banned = Boolean(req.body?.banned);

  const target = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, targetId))
    .limit(1);
  if (target.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (target[0].role === "owner") {
    res.status(403).json({ error: "Cannot ban the owner" });
    return;
  }
  if (targetId === me.id) {
    res.status(400).json({ error: "Cannot ban yourself" });
    return;
  }

  await db.update(usersTable).set({ banned }).where(eq(usersTable.id, targetId));
  const profile = await buildProfile(targetId);
  res.json(profile);
});

router.post("/admin/users/:id/verify", async (req: Request, res: Response) => {
  const me = await requireAdmin(req, res);
  if (!me) return;
  const targetId = strParam(req.params.id);
  const verified = Boolean(req.body?.verified);

  const target = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, targetId))
    .limit(1);
  if (target.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  await db.update(usersTable).set({ verified }).where(eq(usersTable.id, targetId));
  const profile = await buildProfile(targetId);
  res.json(profile);
});

router.post("/admin/users/:id/role", async (req: Request, res: Response) => {
  const me = await requireOwner(req, res);
  if (!me) return;
  const targetId = strParam(req.params.id);
  const role = req.body?.role;

  if (role !== "owner" && role !== "admin" && role !== "user") {
    res.status(400).json({ error: "Invalid role" });
    return;
  }

  const target = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, targetId))
    .limit(1);
  if (target.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  // Owner protection: there must always be at least one owner
  if (target[0].role === "owner" && role !== "owner") {
    const [{ c: ownerCount }] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(usersTable)
      .where(eq(usersTable.role, "owner"));
    if (ownerCount <= 1) {
      res.status(400).json({ error: "Cannot demote the only owner" });
      return;
    }
  }

  await db.update(usersTable).set({ role }).where(eq(usersTable.id, targetId));
  const profile = await buildProfile(targetId);
  res.json(profile);
});

router.get("/admin/content", async (req: Request, res: Response) => {
  const me = await requireAdmin(req, res);
  if (!me) return;

  const rows = await db
    .select({
      content: contentTable,
      owner: usersTable,
      likeCount: sql<number>`(select count(*)::int from likes where likes.content_id = ${contentTable.id})`,
      commentCount: sql<number>`(select count(*)::int from comments where comments.content_id = ${contentTable.id})`,
    })
    .from(contentTable)
    .innerJoin(usersTable, eq(usersTable.id, contentTable.ownerId))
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

router.delete("/admin/content/:id", async (req: Request, res: Response) => {
  const me = await requireAdmin(req, res);
  if (!me) return;
  const id = strParam(req.params.id);
  const rows = await db
    .select()
    .from(contentTable)
    .where(eq(contentTable.id, id))
    .limit(1);
  if (rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await db.delete(contentTable).where(eq(contentTable.id, id));
  res.status(204).end();
});

export default router;
