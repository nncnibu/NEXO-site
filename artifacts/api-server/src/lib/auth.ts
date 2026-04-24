import type { Request, Response } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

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
  return auth.userId;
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

  const [inserted] = await db
    .insert(usersTable)
    .values({
      id: userId,
      username,
      displayName,
      email,
      avatarUrl,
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
