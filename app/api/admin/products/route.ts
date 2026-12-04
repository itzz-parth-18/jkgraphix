
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  let slug = baseSlug || "product";
  let counter = 1;

  while (true) {
    const existing = await (prisma as any).product.findUnique({
      where: { slug },
    });

    if (!existing) break;

    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  return slug;
}

export async function GET() {
  try {
    const session = await auth();

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const products = await (prisma as any).product
      .findMany({
        orderBy: { createdAt: "desc" },
        include: {
          customFields: true,
          sizeVariants: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          },
        },
      });

    const formattedProducts = products.map((p: any) => ({
      ...p,
      price: p.basePrice ?? p.price ?? 0,
      compareAtPrice: p.compareAtPrice ?? null,
      isBestSeller: Boolean(p.isBestSeller),
      isMostPopular: Boolean(p.isMostPopular),
      isBestValue: Boolean(p.isBestValue),
      isOnSale: Boolean(p.isOnSale),
      galleryUrls: Array.isArray(p.galleryUrls)
        ? p.galleryUrls
        : [],
    }));

    return NextResponse.json(formattedProducts, {
      status: 200,
    });
  } catch (error: any) {
    console.error("Error fetching products:", error);

    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      name,
      description,
      basePrice,
      price,
      compareAtPrice,
      sku,
      imageUrl,
      thumbnailUrl,
      galleryUrls,
      boxContents,
      fullDescription,
      shortDescription,
      categoryId,
      status,
      customizationMode,

      // Visibility
      isFeatured,
      showOnHomepage,
      isSeasonal,
      isBestSeller,
      isMostPopular,
      isBestValue,
      isOnSale,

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

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Product name is required" },
        { status: 400 }
      );
    }

    if (!categoryId) {
      return NextResponse.json(
        { error: "Category is required" },
        { status: 400 }
      );
    }

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { type: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Selected category not found" },
        { status: 400 }
      );
    }

    if (sizeVariants !== undefined && !Array.isArray(sizeVariants)) {
      return NextResponse.json(
        { error: "Invalid size variants." },
        { status: 400 }
      );
    }

    if (
      boxContents !== undefined &&
      (!Array.isArray(boxContents) ||
        boxContents.some((item: unknown) => typeof item !== "string"))
    ) {
      return NextResponse.json(
        { error: "Box contents must be a list of text items." },
        { status: 400 }
      );
    }

    const normalizedSizeVariants: Array<{
      size: string;
      price: number;
      originalPrice: number | null;
      isActive: boolean;
      sortOrder: number;
    }> = [];
    for (const [index, entry] of (sizeVariants ?? []).entries()) {
      if (!isRecord(entry) || typeof entry.size !== "string") {
        return NextResponse.json(
          { error: "Every size variant must have a size." },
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

      const rawOriginalPrice = entry.originalPrice;
      let originalPrice: number | null = null;
      if (
        rawOriginalPrice !== undefined &&
        rawOriginalPrice !== null &&
        rawOriginalPrice !== ""
      ) {
        if (
          typeof rawOriginalPrice !== "number" &&
          typeof rawOriginalPrice !== "string"
        ) {
          return NextResponse.json(
            { error: "Original price must be a valid amount." },
            { status: 400 }
          );
        }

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
      }

      normalizedSizeVariants.push({
        size,
        price,
        originalPrice,
        isActive: entry.isActive !== false,
        sortOrder: index,
      });
    }

    const uniqueVariantSizes = new Set(
      normalizedSizeVariants.map((variant) => variant.size.toLowerCase())
    );
    if (uniqueVariantSizes.size !== normalizedSizeVariants.length) {
      return NextResponse.json(
        { error: "Size names must be unique within a product." },
        { status: 400 }
      );
    }

    const activeVariantPrices = normalizedSizeVariants
      .filter((variant) => variant.isActive)
      .map((variant) => variant.price);
    const finalPrice =
      normalizedSizeVariants.length > 0
        ? activeVariantPrices.length > 0
          ? Math.min(...activeVariantPrices)
          : 0
        : Number(
            basePrice !== undefined
              ? basePrice
              : price !== undefined
                ? price
                : 0
          );

    if (!Number.isFinite(finalPrice) || finalPrice < 0) {
      return NextResponse.json(
        { error: "Please enter a valid selling price" },
        { status: 400 }
      );
    }

    let finalCompareAtPrice: number | null = null;

    if (
      normalizedSizeVariants.length === 0 &&
      compareAtPrice !== undefined &&
      compareAtPrice !== null &&
      compareAtPrice !== ""
    ) {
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

    const slug = await generateUniqueSlug(name);

    const finalSku = sku || `SKU-${Date.now()}`;

    const normalizedGalleryUrls = Array.isArray(galleryUrls)
      ? galleryUrls.filter(
          (url: unknown): url is string =>
            typeof url === "string" && url.trim().length > 0
        )
      : [];
    const normalizedBoxContents = (boxContents ?? [])
      .map((item: string) => item.trim())
      .filter(Boolean);

    const finalImageUrl =
      thumbnailUrl ||
      imageUrl ||
      normalizedGalleryUrls[0] ||
      null;

    const finalDesc =
      fullDescription ||
      description ||
      shortDescription ||
      name;

    // Normalize photo configuration.
    const finalRequiresPhoto = Boolean(requiresPhoto);
    const finalAllowMultiplePhotos = Boolean(
      allowMultiplePhotos
    );

    let finalPhotoMinCount = Math.max(
      0,
      Number(
        photoMinCount ??
          (finalRequiresPhoto ? 1 : 0)
      )
    );

    let finalPhotoMaxCount = Math.max(
      1,
      Number(
        photoMaxCount ??
          (finalAllowMultiplePhotos
            ? Math.max(finalPhotoMinCount, 1)
            : 1)
      )
    );

    // Keep configuration logically valid.
    if (!finalAllowMultiplePhotos) {
      finalPhotoMaxCount = 1;
    }

    if (finalPhotoMinCount > finalPhotoMaxCount) {
      finalPhotoMinCount = finalPhotoMaxCount;
    }

    if (
      finalRequiresPhoto &&
      finalPhotoMinCount < 1
    ) {
      finalPhotoMinCount = 1;
    }

    // Validate and normalize customizationMode.
    const validModes = ["QUICK", "FULL", "NONE"];
    if (customizationMode !== undefined && !validModes.includes(customizationMode)) {
      return NextResponse.json({ error: "Invalid customization mode" }, { status: 400 });
    }
    const finalCustomizationMode = customizationMode ?? "QUICK";

    const newProduct = await (prisma as any).product.create({
      data: {
        name: name.trim(),
        slug,
        description: finalDesc,
        basePrice: finalPrice,
        compareAtPrice: finalCompareAtPrice,
        sku: finalSku,
        customizationMode: finalCustomizationMode,

        // Main/thumbnail image.
        imageUrl: finalImageUrl,

        // Ordered product gallery.
        galleryUrls: normalizedGalleryUrls,
        boxContents: normalizedBoxContents,

        status: status || "PUBLISHED",
        categoryId,
        productType: category.type,

        // Visibility.
        isFeatured: Boolean(isFeatured),
        showOnHomepage: Boolean(showOnHomepage),
        isSeasonal: Boolean(isSeasonal),
        isBestSeller: Boolean(isBestSeller),
        isMostPopular: Boolean(isMostPopular),
        isBestValue: Boolean(isBestValue),
        isOnSale: Boolean(isOnSale),

        // Product customization.
        requiresPhoto: finalRequiresPhoto,
        allowMultiplePhotos: finalAllowMultiplePhotos,
        photoMinCount: finalPhotoMinCount,
        photoMaxCount: finalPhotoMaxCount,
        requiresCustomName: Boolean(
          requiresCustomName
        ),
        requiresCustomMessage: Boolean(
          requiresCustomMessage
        ),
        requiresAdditionalNotes: Boolean(
          requiresAdditionalNotes
        ),
        requiresDeliveryDate: Boolean(
          requiresDeliveryDate
        ),
        sizeVariants: normalizedSizeVariants.length > 0
          ? {
              create: normalizedSizeVariants,
            }
          : undefined,
      },
    });

    return NextResponse.json(newProduct, {
      status: 201,
    });
  } catch (error: any) {
    console.error(
      "Error creating product:",
      error
    );

    return NextResponse.json(
      {
        error:
          error.message ||
          "Failed to create product",
      },
      { status: 500 }
    );
  }
}
