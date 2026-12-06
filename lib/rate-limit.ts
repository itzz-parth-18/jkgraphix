import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

function bucketKey(identifier: string) {
  return createHash("sha256").update(identifier).digest("hex");
}

export async function isRateLimited(identifier: string) {
  const key = bucketKey(identifier);
  const rows = await prisma.$queryRaw<Array<{ blockedUntil: Date | null }>>`
    SELECT "blockedUntil"
    FROM "RateLimitBucket"
    WHERE "key" = ${key}
  `;
  return Boolean(rows[0]?.blockedUntil && rows[0].blockedUntil.getTime() > Date.now());
}

export async function recordFailedAttempt(
  identifier: string,
  maxAttempts: number,
  windowMs: number,
  lockoutMs: number
) {
  const key = bucketKey(identifier);
  await prisma.$executeRaw`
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
      END,
      "blockedUntil" = CASE
        WHEN (
          CASE
            WHEN "RateLimitBucket"."windowStartedAt" <= NOW() - (${windowMs} * INTERVAL '1 millisecond') THEN 1
            ELSE "RateLimitBucket"."count" + 1
          END
        ) >= ${maxAttempts}
        THEN NOW() + (${lockoutMs} * INTERVAL '1 millisecond')
        ELSE NULL
      END
  `;
}

export async function clearFailedAttempts(identifier: string) {
  await prisma.rateLimitBucket.deleteMany({ where: { key: bucketKey(identifier) } });
}

export async function consumeRateLimit(
  identifier: string,
  maxAttempts: number,
  windowMs: number
) {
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
