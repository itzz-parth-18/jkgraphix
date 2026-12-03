
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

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

      // Product customization
      requiresPhoto,
      allowMultiplePhotos,
      photoMinCount,
      photoMaxCount,
      requiresCustomName,
      requiresCustomMessage,
      requiresAdditionalNotes,
      requiresDeliveryDate,
    } = body;

    // Fetch existing product to preserve unchanged values.
    const existingProduct = await (prisma as any).product.findUnique({
      where: { id },
      select: {
        id: true,
        basePrice: true,
        compareAtPrice: true,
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

    const finalPrice = priceProvided
      ? Number(rawPrice)
      : Number(existingProduct.basePrice);

    if (
      priceProvided &&
      (!Number.isFinite(finalPrice) || finalPrice < 0)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid selling price" },
        { status: 400 }
      );
    }

    if (priceProvided) {
      updateData.basePrice = finalPrice;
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
      if (compareAtPrice === null || compareAtPrice === "") {
        finalCompareAtPrice = null;
      } else {
        finalCompareAtPrice = Number(compareAtPrice);

        if (
          !Number.isFinite(finalCompareAtPrice) ||
          finalCompareAtPrice <= finalPrice
        ) {
          return NextResponse.json(
            {
              error:
                "Original price must be greater than the selling price",
            },
            { status: 400 }
          );
        }
      }

      updateData.compareAtPrice = finalCompareAtPrice;
    } else if (
      priceProvided &&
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
      updateData.productType = category.type;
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

    const updatedProduct = await (prisma as any).product.update({
      where: { id },
      data: updateData,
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
