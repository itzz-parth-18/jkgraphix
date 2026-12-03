-- AlterTable
ALTER TABLE "CartItem" ADD COLUMN     "productSizeVariantId" TEXT;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "selectedSize" TEXT;

-- CreateTable
CREATE TABLE "ProductSizeVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductSizeVariant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductSizeVariant_productId_isActive_sortOrder_idx" ON "ProductSizeVariant"("productId", "isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ProductSizeVariant_productId_size_key" ON "ProductSizeVariant"("productId", "size");

-- CreateIndex
CREATE INDEX "CartItem_productSizeVariantId_idx" ON "CartItem"("productSizeVariantId");

-- AddForeignKey
ALTER TABLE "ProductSizeVariant" ADD CONSTRAINT "ProductSizeVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productSizeVariantId_fkey" FOREIGN KEY ("productSizeVariantId") REFERENCES "ProductSizeVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
