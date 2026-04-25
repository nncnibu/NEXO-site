import type { Request, Response } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { db, usersTable, type UserRow } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

export function strParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export async function requireUserId(
  req: Request,
  res: Response,
): Promise<string | null> {
  const auth = getAuth(req);
  if (!auth.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  // Block banned users from any authed action
  const rows = await db
    .select({ banned: usersTable.banned })
    .from(usersTable)
    .where(eq(usersTable.id, auth.userId))
    .limit(1);
  if (rows.length > 0 && rows[0].banned) {
    res.status(403).json({ error: "Account banned" });
    return null;
  }
  return auth.userId;
}

export async function requireAdmin(
  req: Request,
  res: Response,
): Promise<UserRow | null> {
  const userId = await requireUserId(req, res);
  if (!userId) return null;
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (rows.length === 0 || (rows[0].role !== "admin" && rows[0].role !== "owner")) {
    res.status(403).json({ error: "Admin access required" });
    return null;
  }
  return rows[0];
}

export async function requireOwner(
  req: Request,
  res: Response,
): Promise<UserRow | null> {
  const userId = await requireUserId(req, res);
  if (!userId) return null;
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (rows.length === 0 || rows[0].role !== "owner") {
    res.status(403).json({ error: "Owner access required" });
    return null;
  }
  return rows[0];
}

export function getOptionalUserId(req: Request): string | null {
  const auth = getAuth(req);
  return auth.userId ?? null;
}

/**
 * Upsert the Clerk user into our local users table on demand.
 * Called by authed mutations to guarantee the user row exists.
 */
export async function ensureUser(userId: string) {
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (existing.length > 0) return existing[0];

  let displayName = "User";
  let avatarUrl: string | null = null;
  let email: string | null = null;
  let baseUsername = `user_${userId.slice(-6).toLowerCase()}`;

  try {
    const clerkUser = await clerkClient.users.getUser(userId);
    displayName =
      [clerkUser.firstName, clerkUser.lastName]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      clerkUser.username ||
      displayName;
    avatarUrl = clerkUser.imageUrl ?? null;
    email = clerkUser.primaryEmailAddress?.emailAddress ?? null;
    if (clerkUser.username) baseUsername = clerkUser.username.toLowerCase();
  } catch {
    // ignore — Clerk may not be reachable in dev
  }

  let username = baseUsername;
  let attempt = 0;
  while (attempt < 5) {
    const collision = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.username, username))
      .limit(1);
    if (collision.length === 0) break;
    attempt += 1;
    username = `${baseUsername}${attempt}`;
  }

  // First registered user becomes the owner
  const [{ c: existingCount }] = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(usersTable);
  const role: "owner" | "user" = existingCount === 0 ? "owner" : "user";
  const verified = role === "owner";

  const [inserted] = await db
    .insert(usersTable)
    .values({
      id: userId,
      username,
      displayName,
      email,
      avatarUrl,
      role,
      verified,
    })
    .onConflictDoNothing({ target: usersTable.id })
    .returning();

  if (inserted) return inserted;
  const [row] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  return row;
}
