import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCartVariantIssue } from "@/lib/cart-variant";
import { lockCartVariantProducts } from "@/lib/cart-variant-lock";

type Params = {
  params: Promise<{
    itemId: string;
  }>;
};

export async function PATCH(
  request: NextRequest,
  { params }: Params
) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { itemId } = await params;
  const userId = session.user.id;

  try {
    const body = await request.json();
    const quantity = Math.max(1, Number(body.quantity));

    return await prisma.$transaction(async (tx) => {
      const item = await tx.cartItem.findFirst({
        where: { id: itemId, cart: { userId } },
        select: { productId: true },
      });
      if (!item) {
        return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
      }

      await lockCartVariantProducts(tx, [item.productId]);
      const existingItem = await tx.cartItem.findFirst({
        where: { id: itemId, productId: item.productId, cart: { userId } },
        include: {
          productSizeVariant: true,
          product: { select: { sizeVariants: { select: { id: true } } } },
        },
      });
      if (!existingItem) {
        return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
      }

      const variantIssue = getCartVariantIssue(existingItem);
      if (variantIssue) {
        return NextResponse.json({ error: variantIssue }, { status: 409 });
      }

      const updatedItem = await tx.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
      return NextResponse.json(updatedItem);
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "Failed to update quantity.",
      },
      {
        status: 500,
      }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: Params
) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { itemId } = await params;

  try {
    const existingItem = await prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cart: {
          userId: session.user.id,
        },
      },
    });

    if (!existingItem) {
      return NextResponse.json(
        { error: "Cart item not found" },
        { status: 404 }
      );
    }

    await prisma.cartItem.delete({
      where: {
        id: itemId,
      },
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "Failed to remove cart item.",
      },
      {
        status: 500,
      }
    );
  }
}