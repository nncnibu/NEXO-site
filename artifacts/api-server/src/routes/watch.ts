import { Router, type IRouter, type Request, type Response } from "express";
import { db, watchHistoryTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { UpdateWatchPositionBody } from "@workspace/api-zod";
import { ensureUser, requireUserId, strParam } from "../lib/auth";

const router: IRouter = Router();

router.get("/content/:id/watch", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  const id = strParam(req.params.id);
  const rows = await db
    .select()
    .from(watchHistoryTable)
    .where(
      and(
        eq(watchHistoryTable.userId, userId),
        eq(watchHistoryTable.contentId, id),
      ),
    )
    .limit(1);
  if (rows.length === 0) {
    res.json({ contentId: id, positionSec: 0, durationSec: null });
    return;
  }
  res.json({
    contentId: rows[0].contentId,
    positionSec: rows[0].positionSec,
    durationSec: rows[0].durationSec,
  });
});

router.post("/content/:id/watch", async (req: Request, res: Response) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;
  await ensureUser(userId);
  const id = strParam(req.params.id);
  const parsed = UpdateWatchPositionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { positionSec, deltaSec, durationSec } = parsed.data;
  const safeDelta = Math.max(0, Math.min(deltaSec ?? 0, 600));

  await db
    .insert(watchHistoryTable)
    .values({
      userId,
      contentId: id,
      positionSec,
      durationSec: durationSec ?? null,
      totalWatchedSec: safeDelta,
      lastWatchedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [watchHistoryTable.userId, watchHistoryTable.contentId],
      set: {
        positionSec,
        durationSec: durationSec ?? null,
        totalWatchedSec: sql`${watchHistoryTable.totalWatchedSec} + ${safeDelta}`,
        lastWatchedAt: new Date(),
      },
    });

  res.json({ contentId: id, positionSec, durationSec: durationSec ?? null });
});

export default router;
