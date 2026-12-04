import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCart } from "@/lib/cart";
import { customizationForMode, validateCustomizations } from "@/lib/product-customization";
import { lockCartVariantProducts } from "@/lib/cart-variant-lock";

export async function GET() {
  try {
    const cart = await getCart();

    if (!cart) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    return NextResponse.json(cart);
  } catch (error: any) {
    console.error("GET /api/cart ERROR:");
    console.error(error);

    return NextResponse.json(
      {
        message: error?.message,
        code: error?.code,
        meta: error?.meta,
        stack:
          process.env.NODE_ENV === "development"
            ? error?.stack
            : undefined,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }
  const email = session.user.email;

  try {
    const body = await request.json();

    const {
      productId,
      quantity,
      customizations,
      variantId,
      productSizeVariantId,
    } = body;

    if (!productId || typeof productId !== "string") {
      return NextResponse.json(
        { error: "Product ID is required." },
        { status: 400 }
      );
    }

    const requestedQuantity = Number(quantity ?? 1);

    if (
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity < 1
    ) {
      return NextResponse.json(
        { error: "Invalid quantity." },
        { status: 400 }
      );
    }

    return await prisma.$transaction(async (tx) => {
    await lockCartVariantProducts(tx, [productId]);

    /*
     * IMPORTANT:
     * Fetch the product from DB before accepting customization data.
     * This prevents client-side validation from being the only protection.
     */
    const product = await tx.product.findUnique({
      where: {
        id: productId,
      },
      include: {
        sizeVariants: true,
        customFields: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const savedCustomizations = customizationForMode(product.customizationMode, customizations);

    const requestedVariantId =
      typeof variantId === "string"
        ? variantId
        : typeof productSizeVariantId === "string"
          ? productSizeVariantId
          : null;

    const activeVariants = product.sizeVariants.filter(
      (variant) => variant.isActive
    );

    let selectedVariant: (typeof activeVariants)[number] | null = null;

    if (product.sizeVariants.length > 0) {
      if (activeVariants.length === 0) {
        return NextResponse.json(
          { error: "This product has no available sizes." },
          { status: 400 }
        );
      }

      if (!requestedVariantId) {
        return NextResponse.json(
          { error: "Please select a size." },
          { status: 400 }
        );
      }

      selectedVariant =
        activeVariants.find(
          (variant) => variant.id === requestedVariantId
        ) ?? null;

      if (!selectedVariant) {
        return NextResponse.json(
          { error: "The selected size is unavailable. Please update your cart." },
          { status: 400 }
        );
      }
    } else if (requestedVariantId) {
      return NextResponse.json(
        { error: "The selected size is unavailable. Please update your cart." },
        { status: 400 }
      );
    }

    /*
     * SERVER-SIDE CUSTOMIZATION VALIDATION
     */
    const customizationErrors = validateCustomizations(
      product,
      savedCustomizations
    );

    if (customizationErrors.length > 0) {
      return NextResponse.json(
        {
          error: "Invalid customization.",
          validationErrors: customizationErrors,
        },
        { status: 400 }
      );
    }

    const user = await tx.user.findUnique({
      where: {
        email,
      },
      include: {
        cart: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
    }

    let cart = user.cart;

    if (!cart) {
      cart = await tx.cart.create({
        data: {
          userId: user.id,
        },
      });
    }

    const existingItems = await tx.cartItem.findMany({
      where: {
        cartId: cart.id,
        productId,
        productSizeVariantId: selectedVariant?.id ?? null,
      },
    });

    const matchingItem = existingItems.find(
      (item) =>
        item.productSizeVariantId === (selectedVariant?.id ?? null) &&
        JSON.stringify(item.customizations ?? {}) ===
        JSON.stringify(savedCustomizations ?? {})
    );

    if (matchingItem) {
      const updatedItem = await tx.cartItem.update({
        where: {
          id: matchingItem.id,
        },
        data: {
          quantity:
            matchingItem.quantity + requestedQuantity,
        },
      });

      return NextResponse.json(updatedItem);
    }

    const cartItem = await tx.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        productSizeVariantId: selectedVariant?.id ?? null,
        quantity: requestedQuantity,
        customizations: savedCustomizations,
      },
    });

    return NextResponse.json(cartItem);
    });
  } catch (error) {
    console.error("POST /api/cart ERROR:");
    console.error(error);

    return NextResponse.json(
      { error: "Failed to add item to cart." },
      { status: 500 }
    );
  }
}