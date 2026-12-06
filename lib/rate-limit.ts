
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

const RETENTION_MS = 24 * 60 * 60 * 1000;
const CLEANUP_PROBABILITY = 0.01;

let runtimeDiagnosticLogged = false;

function bucketKey(identifier: string) {
  return createHash("sha256").update(identifier).digest("hex");
}

async function logRuntimeDatabaseDiagnostic() {
  if (runtimeDiagnosticLogged) return;

  try {
    const result = await prisma.$queryRaw<
      Array<{
        db: string;
        schema: string;
        db_user: string;
        search_path: string;
        rate_limit_table: string | null;
      }>
    >`
      SELECT
        current_database() AS db,
        current_schema() AS schema,
        current_user AS db_user,
        current_setting('search_path') AS search_path,
        to_regclass('"RateLimitBucket"')::text AS rate_limit_table
    `;

    console.error(
      "[DB_RUNTIME_DIAGNOSTIC]",
      JSON.stringify(result)
    );

    runtimeDiagnosticLogged = true;
  } catch (error) {
    console.error(
      "[DB_RUNTIME_DIAGNOSTIC_FAILED]",
      error
    );
  }
}

async function occasionallyPruneExpiredBuckets() {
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
  await logRuntimeDatabaseDiagnostic();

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
