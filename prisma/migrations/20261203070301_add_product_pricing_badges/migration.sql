-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "compareAtPrice" DOUBLE PRECISION,
ADD COLUMN     "isBestValue" BOOLEAN NOT NULL DEFAULT false;
