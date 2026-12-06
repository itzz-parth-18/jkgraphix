import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

const RETENTION_MS = 24 * 60 * 60 * 1000;
const CLEANUP_PROBABILITY = 0.01;

function bucketKey(identifier: string) {
  return createHash("sha256").update(identifier).digest("hex");
}

async function occasionallyPruneExpiredBuckets() {
  // A small percentage of requests perform cleanup so the table does not grow
  // forever without adding a cleanup query to every login/contact request.
  if (Math.random() >= CLEANUP_PROBABILITY) return;

  const cutoff = new Date(Date.now() - RETENTION_MS);
  const now = new Date();

  await prisma.rateLimitBucket.deleteMany({
    where: {
      windowStartedAt: { lt: cutoff },
      OR: [
        { blockedUntil: null },
        { blockedUntil: { lt: now } },
      ],
    },
  });
}

export async function clearFailedAttempts(identifier: string) {
  await prisma.rateLimitBucket.deleteMany({
    where: { key: bucketKey(identifier) },
  });
}

export async function consumeRateLimit(
  identifier: string,
  maxAttempts: number,
  windowMs: number
) {
  await occasionallyPruneExpiredBuckets();

  const key = bucketKey(identifier);
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimitBucket" ("key", "count", "windowStartedAt", "blockedUntil")
    VALUES (${key}, 1, NOW(), NULL)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."windowStartedAt" <= NOW() - (${windowMs} * INTERVAL '1 millisecond') THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "RateLimitBucket"."windowStartedAt" <= NOW() - (${windowMs} * INTERVAL '1 millisecond') THEN NOW()
        ELSE "RateLimitBucket"."windowStartedAt"
      END
    RETURNING "count"
  `;

  return (rows[0]?.count ?? maxAttempts + 1) <= maxAttempts;
}
