
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Prisma } from "@prisma/client";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await req.json();

    const {
      name,
      description,
      basePrice,
      price,
      compareAtPrice,
      sku,
      imageUrl,
      galleryUrls,
      status,
      customizationMode,
      productType,

      // Product customization
      requiresPhoto,
      allowMultiplePhotos,
      photoMinCount,
      photoMaxCount,
      requiresCustomName,
      requiresCustomMessage,
      requiresAdditionalNotes,
      requiresDeliveryDate,
      sizeVariants,
    } = body;

    // Fetch existing product to preserve unchanged values.
    const existingProduct = await (prisma as any).product.findUnique({
      where: { id },
      select: {
        id: true,
        categoryId: true,
        basePrice: true,
        compareAtPrice: true,
        sizeVariants: {
          select: {
            id: true,
            price: true,
            originalPrice: true,
            isActive: true,
          },
        },
      },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    const updateData: any = {};

    // Selling price.
    const priceProvided =
      basePrice !== undefined || price !== undefined;

    const rawPrice =
      basePrice !== undefined ? basePrice : price;

    const submittedPrice = priceProvided
      ? Number(rawPrice)
      : Number(existingProduct.basePrice);

    if (
      priceProvided &&
      existingProduct.sizeVariants.length === 0 &&
      !(Array.isArray(sizeVariants) && sizeVariants.length > 0) &&
      (!Number.isFinite(submittedPrice) || submittedPrice < 0)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid selling price" },
        { status: 400 }
      );
    }

    if (
      priceProvided &&
      existingProduct.sizeVariants.length === 0 &&
      !(Array.isArray(sizeVariants) && sizeVariants.length > 0)
    ) {
      updateData.basePrice = submittedPrice;
    }

    // Original price / MRP.
    const compareAtPriceProvided =
      compareAtPrice !== undefined;

    let finalCompareAtPrice: number | null =
      existingProduct.compareAtPrice === null ||
      existingProduct.compareAtPrice === undefined
        ? null
        : Number(existingProduct.compareAtPrice);

    if (compareAtPriceProvided) {
      finalCompareAtPrice =
        compareAtPrice === null || compareAtPrice === ""
          ? null
          : Number(compareAtPrice);
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return NextResponse.json(
          { error: "Product name is required" },
          { status: 400 }
        );
      }

      updateData.name = name.trim();
    }

    if (description !== undefined) {
      updateData.description = description;
    }

    if (sku !== undefined) {
      updateData.sku = sku;
    }

    if (imageUrl !== undefined) {
      updateData.imageUrl = imageUrl;
    }

    // Save the gallery in the exact order received.
    if (galleryUrls !== undefined) {
      updateData.galleryUrls = Array.isArray(galleryUrls)
        ? galleryUrls.filter(
            (url: unknown): url is string =>
              typeof url === "string" &&
              url.trim().length > 0
          )
        : [];
    }

    if (body.boxContents !== undefined) {
      if (
        !Array.isArray(body.boxContents) ||
        body.boxContents.some((item: unknown) => typeof item !== "string")
      ) {
        return NextResponse.json(
          { error: "Box contents must be a list of text items." },
          { status: 400 }
        );
      }

      updateData.boxContents = body.boxContents
        .map((item: string) => item.trim())
        .filter(Boolean);
    }

    // Category + product type.
    if (body.categoryId !== undefined) {
      if (!body.categoryId) {
        return NextResponse.json(
          { error: "Category is required" },
          { status: 400 }
        );
      }

      const category = await prisma.category.findUnique({
        where: { id: body.categoryId },
        select: { type: true },
      });

      if (!category) {
        return NextResponse.json(
          { error: "Selected category not found" },
          { status: 400 }
        );
      }

      updateData.categoryId = body.categoryId;
      if (body.categoryId !== existingProduct.categoryId) {
        updateData.productType = category.type;
      }
    }

    if (productType !== undefined) {
      if (productType !== "QUICK_CUSTOMIZE" && productType !== "DESIGN_CONSULTATION") {
        return NextResponse.json({ error: "Invalid product type" }, { status: 400 });
      }
      updateData.productType = productType;
    }

    // Visibility options.
    if (body.isFeatured !== undefined) {
      updateData.isFeatured = Boolean(body.isFeatured);
    }

    if (body.showOnHomepage !== undefined) {
      updateData.showOnHomepage = Boolean(body.showOnHomepage);
    }

    if (body.isSeasonal !== undefined) {
      updateData.isSeasonal = Boolean(body.isSeasonal);
    }

    if (body.isBestSeller !== undefined) {
      updateData.isBestSeller = Boolean(body.isBestSeller);
    }

    if (body.isMostPopular !== undefined) {
      updateData.isMostPopular = Boolean(body.isMostPopular);
    }

    if (body.isBestValue !== undefined) {
      updateData.isBestValue = Boolean(body.isBestValue);
    }

    if (body.isOnSale !== undefined) {
      updateData.isOnSale = Boolean(body.isOnSale);
    }

    // Product customization.
    if (requiresPhoto !== undefined) {
      updateData.requiresPhoto = Boolean(requiresPhoto);
    }

    if (allowMultiplePhotos !== undefined) {
      updateData.allowMultiplePhotos =
        Boolean(allowMultiplePhotos);
    }

    if (photoMinCount !== undefined) {
      const value = Number(photoMinCount);

      if (!Number.isFinite(value)) {
        return NextResponse.json(
          { error: "Invalid minimum photo count" },
          { status: 400 }
        );
      }

      updateData.photoMinCount = Math.max(
        0,
        Math.floor(value)
      );
    }

    if (photoMaxCount !== undefined) {
      const value = Number(photoMaxCount);

      if (!Number.isFinite(value)) {
        return NextResponse.json(
          { error: "Invalid maximum photo count" },
          { status: 400 }
        );
      }

      updateData.photoMaxCount = Math.max(
        1,
        Math.floor(value)
      );
    }

    if (requiresCustomName !== undefined) {
      updateData.requiresCustomName =
        Boolean(requiresCustomName);
    }

    if (requiresCustomMessage !== undefined) {
      updateData.requiresCustomMessage =
        Boolean(requiresCustomMessage);
    }

    if (requiresAdditionalNotes !== undefined) {
      updateData.requiresAdditionalNotes =
        Boolean(requiresAdditionalNotes);
    }

    if (requiresDeliveryDate !== undefined) {
      updateData.requiresDeliveryDate =
        Boolean(requiresDeliveryDate);
    }

    // Handle customizationMode.
    if (customizationMode !== undefined) {
      const validModes = ["QUICK", "FULL", "NONE"];
      if (validModes.includes(customizationMode)) {
        updateData.customizationMode = customizationMode;
      } else {
        return NextResponse.json({ error: "Invalid customization mode" }, { status: 400 });
      }
    }

    // Keep photo configuration logically valid.
    if (updateData.allowMultiplePhotos === false) {
      updateData.photoMaxCount = 1;
    }

    const effectivePhotoMin =
      updateData.photoMinCount;

    const effectivePhotoMax =
      updateData.photoMaxCount;

    if (
      effectivePhotoMin !== undefined &&
      effectivePhotoMax !== undefined &&
      effectivePhotoMin > effectivePhotoMax
    ) {
      updateData.photoMinCount = effectivePhotoMax;
    }

    if (
      updateData.requiresPhoto === true &&
      updateData.photoMinCount !== undefined &&
      updateData.photoMinCount < 1
    ) {
      updateData.photoMinCount = 1;
    }

    // Update status only when explicitly provided.
    if (status !== undefined && status !== null && status !== "") {
      const upperStatus = status.toString().toUpperCase();

      if (upperStatus.includes("DRAFT")) {
        updateData.status = "DRAFT";
      } else if (
        upperStatus.includes("OUT") ||
        upperStatus.includes("STOCK")
      ) {
        updateData.status = "OUT_OF_STOCK";
      } else {
        updateData.status = "PUBLISHED";
      }
    }

    let normalizedSizeVariants: Array<{
      id?: string;
      size: string;
      price: number;
      originalPrice?: number | null;
      isActive: boolean;
      sortOrder: number;
    }> | null = null;

    if (sizeVariants !== undefined) {
      if (!Array.isArray(sizeVariants)) {
        return NextResponse.json(
          { error: "Invalid size variants." },
          { status: 400 }
        );
      }

      normalizedSizeVariants = [];
      for (const [index, entry] of sizeVariants.entries()) {
        if (
          !isRecord(entry) ||
          typeof entry.size !== "string" ||
          (entry.id !== undefined && typeof entry.id !== "string")
        ) {
          return NextResponse.json(
            { error: "Invalid size variant." },
            { status: 400 }
          );
        }

        const size = entry.size.trim();
        const price = Number(entry.price);
        if (!size || !Number.isFinite(price) || price < 0) {
          return NextResponse.json(
            { error: "Every size variant must have a name and valid price." },
            { status: 400 }
          );
        }

        const originalPriceProvided = Object.prototype.hasOwnProperty.call(
          entry,
          "originalPrice"
        );
        let originalPrice: number | null | undefined;
        if (originalPriceProvided) {
          const rawOriginalPrice = entry.originalPrice;
          if (
            rawOriginalPrice === null ||
            rawOriginalPrice === ""
          ) {
            originalPrice = null;
          } else if (
            typeof rawOriginalPrice === "number" ||
            typeof rawOriginalPrice === "string"
          ) {
            originalPrice = Number(rawOriginalPrice);
            if (
              !Number.isFinite(originalPrice) ||
              originalPrice <= price
            ) {
              return NextResponse.json(
                {
                  error:
                    "Each original price must be greater than its variant selling price.",
                },
                { status: 400 }
              );
            }
          } else {
            return NextResponse.json(
              { error: "Original price must be a valid amount." },
              { status: 400 }
            );
          }
        } else if (typeof entry.id === "string") {
          const existingVariant = existingProduct.sizeVariants.find(
            (variant: { id: string }) => variant.id === entry.id
          );
          if (
            existingVariant?.originalPrice != null &&
            Number(existingVariant.originalPrice) <= price
          ) {
            return NextResponse.json(
              {
                error:
                  "Each original price must be greater than its variant selling price.",
              },
              { status: 400 }
            );
          }
        }

        const normalizedVariant: {
          id?: string;
          size: string;
          price: number;
          originalPrice?: number | null;
          isActive: boolean;
          sortOrder: number;
        } = {
          id: typeof entry.id === "string" ? entry.id : undefined,
          size,
          price,
          isActive: entry.isActive !== false,
          sortOrder: index,
        };
        if (originalPriceProvided) {
          normalizedVariant.originalPrice = originalPrice;
        }
        normalizedSizeVariants.push(normalizedVariant);
      }

      const sizes = normalizedSizeVariants.map((variant) =>
        variant.size.toLowerCase()
      );
      if (new Set(sizes).size !== sizes.length) {
        return NextResponse.json(
          { error: "Size names must be unique within a product." },
          { status: 400 }
        );
      }

      const incomingIds = normalizedSizeVariants
        .map((variant) => variant.id)
        .filter((variantId): variantId is string => Boolean(variantId));
      const ownedVariantCount = incomingIds.length
        ? await prisma.productSizeVariant.count({
            where: {
              productId: id,
              id: { in: incomingIds },
            },
          })
        : 0;
      if (ownedVariantCount !== incomingIds.length) {
        return NextResponse.json(
          { error: "One or more size variants do not belong to this product." },
          { status: 400 }
        );
      }
    }

    const usesVariantPricing =
      existingProduct.sizeVariants.length > 0 ||
      (normalizedSizeVariants !== null &&
        normalizedSizeVariants.length > 0);
    const effectiveSizeVariants =
      normalizedSizeVariants ?? existingProduct.sizeVariants;
    const activeVariantPrices = effectiveSizeVariants
      .filter((variant: { isActive: boolean }) => variant.isActive)
      .map((variant: { price: number | string | Prisma.Decimal }) =>
        Number(variant.price)
      );
    const finalPrice = usesVariantPricing
      ? activeVariantPrices.length > 0
        ? Math.min(...activeVariantPrices)
        : 0
      : submittedPrice;

    if (
      !usesVariantPricing &&
      priceProvided &&
      (!Number.isFinite(finalPrice) || finalPrice < 0)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid selling price" },
        { status: 400 }
      );
    }

    if (usesVariantPricing || priceProvided) {
      updateData.basePrice = finalPrice;
    }

    if (!usesVariantPricing) {
      if (compareAtPriceProvided) {
        if (
          finalCompareAtPrice !== null &&
          (!Number.isFinite(finalCompareAtPrice) ||
            finalCompareAtPrice <= finalPrice)
        ) {
          return NextResponse.json(
            {
              error: "Original price must be greater than the selling price",
            },
            { status: 400 }
          );
        }
        updateData.compareAtPrice = finalCompareAtPrice;
      } else if (
        (priceProvided || normalizedSizeVariants !== null) &&
        finalCompareAtPrice !== null &&
        finalCompareAtPrice <= finalPrice
      ) {
        return NextResponse.json(
          {
            error:
              "New selling price cannot be equal to or greater than the existing original price. Update the original price as well.",
          },
          { status: 400 }
        );
      }
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id },
        data: updateData,
      });

      if (normalizedSizeVariants !== null) {
        const incomingIds = normalizedSizeVariants
          .map((variant) => variant.id)
          .filter((variantId): variantId is string => Boolean(variantId));

        const existingVariants = await tx.productSizeVariant.findMany({
          where: { productId: id },
          select: { id: true, size: true },
        });
        const currentSizeById = new Map(
          existingVariants.map((variant) => [variant.id, variant.size])
        );
        const reservedSizes = new Set([
          ...existingVariants.map((variant) => variant.size.toLowerCase()),
          ...normalizedSizeVariants.map((variant) => variant.size.toLowerCase()),
        ]);

        await tx.productSizeVariant.updateMany({
          where: {
            productId: id,
            ...(incomingIds.length > 0
              ? { id: { notIn: incomingIds } }
              : {}),
          },
          data: {
            isActive: false,
          },
        });

        for (const variant of normalizedSizeVariants) {
          const currentSize = variant.id
            ? currentSizeById.get(variant.id)
            : undefined;

          if (variant.id && currentSize !== undefined && currentSize !== variant.size) {
            let temporarySize = `__variant_edit_${variant.id}`;
            let suffix = 0;
            while (reservedSizes.has(temporarySize.toLowerCase())) {
              suffix += 1;
              temporarySize = `__variant_edit_${variant.id}_${suffix}`;
            }

            reservedSizes.add(temporarySize.toLowerCase());
            await tx.productSizeVariant.update({
              where: { id: variant.id },
              data: { size: temporarySize },
            });
          }
        }

        for (const variant of normalizedSizeVariants) {
          const originalPriceData =
            variant.originalPrice === undefined
              ? {}
              : {
                  originalPrice:
                    variant.originalPrice === null
                      ? null
                      : new Prisma.Decimal(variant.originalPrice),
                };

          if (variant.id) {
            await tx.productSizeVariant.update({
              where: { id: variant.id },
              data: {
                size: variant.size,
                price: new Prisma.Decimal(variant.price),
                ...originalPriceData,
                isActive: variant.isActive,
                sortOrder: variant.sortOrder,
              },
            });
          } else {
            await tx.productSizeVariant.create({
              data: {
                productId: id,
                size: variant.size,
                price: new Prisma.Decimal(variant.price),
                ...originalPriceData,
                isActive: variant.isActive,
                sortOrder: variant.sortOrder,
              },
            });
          }
        }
      }

      return product;
    });

    return NextResponse.json(updatedProduct, {
      status: 200,
    });
  } catch (error: any) {
    console.error("Error updating product API:", error);

    return NextResponse.json(
      {
        error:
          error.message ||
          "Failed to update product",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Check for blocking active/incomplete orders.
    const blockingOrderItems =
      await prisma.orderItem.findMany({
        where: {
          productId: id,
          order: {
            adminDeletedAt: null,
            status: {
              notIn: [
                "COMPLETED",
                "CANCELLED",
              ],
            },
          },
        },
        select: {
          orderId: true,
        },
      });

    if (blockingOrderItems.length > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete this product because it is linked to ${blockingOrderItems.length} active order(s). Complete or delete those order(s) first.`,
        },
        { status: 400 }
      );
    }

    // Delete the product.
    // Historical completed order items remain
    // due to onDelete: SetNull on the relation.
    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json(
      { success: true },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting product:", error);

    return NextResponse.json(
      {
        error:
          error.message ||
          "Failed to delete product",
      },
      { status: 500 }
    );
  }
}
