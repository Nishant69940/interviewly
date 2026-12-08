import { prisma } from "./prisma";
import { computeSessionSummary } from "./scoring";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns the UTC Date corresponding to 00:00:00 IST (UTC+5:30) of the current day.
 */
export function getStartOfTodayIST(now: Date = new Date()): Date {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  istNow.setUTCHours(0, 0, 0, 0);
  return new Date(istNow.getTime() - IST_OFFSET_MS);
}

/**
 * Finds any ACTIVE sessions for the user whose server-authoritative `endsAt` has passed
 * and finalizes them as TIMED_OUT with an accurate consistent totalScore so they never
 * stay stuck as ACTIVE forever.
 */
export async function expireStaleSessions(userId: string) {
  const now = new Date();
  const stale = await prisma.mockSession.findMany({
    where: {
      userId,
      status: "ACTIVE",
      endsAt: { lte: now },
    },
    include: {
      turns: { include: { score: true } },
    },
  });

  for (const session of stale) {
    // Delete unanswered empty turns so abandoned sessions don't show bogus pending alerts
    const emptyTurnIds = session.turns
      .filter((t) => !t.answeredAt && !t.answerText.trim())
      .map((t) => t.id);

    if (emptyTurnIds.length > 0) {
      await prisma.sessionTurn.deleteMany({
        where: { id: { in: emptyTurnIds } },
      });
    }

    const scoredAxes = session.turns
      .map((t) => t.score)
      .filter((s): s is NonNullable<typeof s> => Boolean(s && s.status === "SCORED"));

    const summary = computeSessionSummary(scoredAxes);

    await prisma.mockSession.update({
      where: { id: session.id },
      data: {
        status: "TIMED_OUT",
        completedAt: session.endsAt,
        totalScore: summary.totalScore,
      },
    });
  }
}
