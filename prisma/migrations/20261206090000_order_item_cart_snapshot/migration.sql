ALTER TABLE "OrderItem"
  ADD COLUMN "cartItemId" TEXT,
  ADD COLUMN "cartVariantId" TEXT,
  ADD COLUMN "cartCustomizations" JSONB;
