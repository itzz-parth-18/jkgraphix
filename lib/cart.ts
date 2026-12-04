
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCartVariantIssue } from "@/lib/cart-variant";
import type { Prisma } from "@prisma/client";

export async function getCart(userId?: string) {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const session = await auth();

    if (!session?.user?.email) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: {
        email: session.user.email,
      },
      select: {
        id: true,
      },
    });

    resolvedUserId = user?.id;
  }

  if (!resolvedUserId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      id: resolvedUserId,
    },
    include: {
      cart: {
        include: {
          items: {
            include: {
              productSizeVariant: true,
              product: {
                include: {
                  customFields: {
                    orderBy: {
                      sortOrder: "asc",
                    },
                  },
                  sizeVariants: {
                    select: { id: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user?.cart) return null;

  return {
    ...user.cart,
    items: user.cart.items.map((item) => ({
      ...item,
      variantIssue: getCartVariantIssue(item),
    })),
  };
}

/**
 * Lightweight cart query for payment/order creation.
 *
 * Only fetches data required to calculate the server-side amount
 * and create the internal order.
 */
export async function getPaymentCart(userId: string, db: Pick<Prisma.TransactionClient, "cart"> = prisma) {
  const cart = await db.cart.findUnique({
    where: {
      userId,
    },
    include: {
      items: {
        include: {
          productSizeVariant: true,
          product: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              basePrice: true,
              customizationMode: true,
              requiresPhoto: true,
              allowMultiplePhotos: true,
              photoMinCount: true,
              photoMaxCount: true,
              requiresCustomName: true,
              requiresCustomMessage: true,
              requiresAdditionalNotes: true,
              requiresDeliveryDate: true,
              customFields: {
                select: { id: true, label: true, isRequired: true },
              },
              sizeVariants: {
                select: {
                  id: true,
                  isActive: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return cart;
}
