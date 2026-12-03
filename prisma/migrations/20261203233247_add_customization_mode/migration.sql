-- CreateEnum for CustomizationMode
CREATE TYPE "CustomizationMode" AS ENUM ('QUICK', 'FULL', 'NONE');

-- AlterTable Product: Add customizationMode with default QUICK for backward compatibility
ALTER TABLE "Product" ADD COLUMN "customizationMode" "CustomizationMode" NOT NULL DEFAULT 'QUICK';
