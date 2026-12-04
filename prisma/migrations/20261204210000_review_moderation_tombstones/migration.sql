ALTER TABLE "Review"
    ALTER COLUMN "rating" DROP NOT NULL,
    ALTER COLUMN "text" DROP NOT NULL,
    ADD COLUMN "deletedAt" TIMESTAMP(3);

ALTER TABLE "Review" ADD CONSTRAINT "Review_content_state_check" CHECK (
    ("deletedAt" IS NULL AND "rating" IS NOT NULL AND "text" IS NOT NULL)
    OR
    ("deletedAt" IS NOT NULL AND "rating" IS NULL AND "text" IS NULL)
);
