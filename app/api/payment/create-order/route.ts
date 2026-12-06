import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPaymentCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";
import { calculateShippingCost } from "@/lib/shipping";
import { customizationForMode, validateCustomizations } from "@/lib/product-customization";
import { getCartVariantIssue } from "@/lib/cart-variant";
import { lockCart, lockCartItems, lockCartVariantProducts } from "@/lib/cart-variant-lock";
import { isSavedCustomerAddress } from "@/lib/customer-addresses";
import {
  PaymentStatus,
  OrderStatus,
  Prisma,
} from "@prisma/client";

function generateOrderNumber() {
  return `JKG-${new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "")}-${Date.now()
    .toString()
    .slice(-6)}`;
}

export async function POST() {
  const requestStart = performance.now();

  try {
    /*
     * 1. Authenticate request
     */
    const authStart = performance.now();

    const session = await auth();

    

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    /*
     * 2. Fetch only the cart/product data required
     *    for payment and order creation.
     *
     * Product customization requirements are also fetched
     * so they can be checked before an order is created.
     */
    const cartStart = performance.now();

    const cart = await getPaymentCart(session.user.id);

    

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { error: "Cart is empty." },
        { status: 400 }
      );
    }

    /*
     * 3. Calculate subtotal from database product prices.
     *
     * Client-side prices are never trusted.
     */
    const calculationStart = performance.now();

    for (const item of cart.items) {
      const customizationErrors = validateCustomizations(item.product, item.customizations);
      if (customizationErrors.length > 0) {
        return NextResponse.json(
          { error: `Please update the customization for ${item.product.name}.`, validationErrors: customizationErrors },
          { status: 409 }
        );
      }
      const variantIssue = getCartVariantIssue(item);
      if (variantIssue) {
        return NextResponse.json(
          { error: `${variantIssue} Please update your cart.` },
          { status: 409 }
        );
      }
    }

    const subtotal = cart.items.reduce((total, item) => {
      const unitPrice = item.productSizeVariant?.isActive
        ? Number(item.productSizeVariant.price)
        : Number(item.product.basePrice);
      return total + unitPrice * item.quantity;
    }, 0);

    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return NextResponse.json(
        { error: "Invalid order amount." },
        { status: 400 }
      );
    }

    /*
     * Shipping is recalculated on the server.
     *
     * Client-provided shipping cost is never trusted.
     */
    if (!cart.pinCode) {
      return NextResponse.json(
        { error: "Shipping information is incomplete." },
        { status: 400 }
      );
    }

    let shippingCost: number;

    try {
      shippingCost = calculateShippingCost(
        subtotal,
        cart.pinCode
      );
    } catch {
      return NextResponse.json(
        { error: "Invalid shipping PIN Code." },
        { status: 400 }
      );
    }

    const totalAmount = subtotal + shippingCost;
    const amountInPaise = Math.round(
      totalAmount * 100
    );

    

    if (
      !Number.isFinite(amountInPaise) ||
      amountInPaise <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid order amount." },
        { status: 400 }
      );
    }

    /*
     * Customer email comes from the saved cart first,
     * then authenticated session as fallback.
     */
    const customerEmail =
      cart.email ?? session.user.email;

    if (!customerEmail) {
      return NextResponse.json(
        { error: "Customer email not found." },
        { status: 400 }
      );
    }

    const shippingAddress = [
      cart.addressLine1,
      cart.addressLine2,
      cart.city,
      cart.state,
      cart.pinCode,
      cart.country,
    ]
      .filter(Boolean)
      .join(", ");

    /*
     * 4. Create internal order first.
     *
     * The order is bound to:
     *
     * authenticated user
     * server-calculated subtotal
     * server-calculated shipping
     * server-calculated total
     *
     * before Razorpay checkout starts.
     */
    const orderCreateStart = performance.now();

    const userId = session.user.id;
    const pendingResult = await prisma.$transaction(async (tx) => {
      const productIds = [...new Set(cart.items.map((item) => item.productId))];
      await lockCartVariantProducts(tx, productIds);
      // The cart lock blocks shipping changes and FK-checked inserts; item locks block updates and deletes.
      await lockCart(tx, cart.id);
      await lockCartItems(tx, cart.id);
      const currentCart = await getPaymentCart(userId, tx);
      if (!currentCart || currentCart.items.length !== cart.items.length) {
        return { error: "Your cart changed. Please review it and try again." };
      }

      const originalItems = new Map(cart.items.map((item) => [item.id, item]));
      for (const item of currentCart.items) {
        const variantIssue = getCartVariantIssue(item);
        if (variantIssue) return { error: `${variantIssue} Please update your cart.` };
        if (validateCustomizations(item.product, item.customizations).length > 0) {
          return { error: `Please update the customization for ${item.product.name}.` };
        }
        const original = originalItems.get(item.id);
        if (!original || original.productId !== item.productId ||
            original.productSizeVariantId !== item.productSizeVariantId ||
            original.quantity !== item.quantity ||
            JSON.stringify(original.customizations) !== JSON.stringify(item.customizations) ||
            Number(original.productSizeVariant?.price ?? original.product.basePrice) !== Number(item.productSizeVariant?.price ?? item.product.basePrice) ||
            original.productSizeVariant?.size !== item.productSizeVariant?.size ||
            original.product.name !== item.product.name ||
            original.product.imageUrl !== item.product.imageUrl ||
            original.product.customizationMode !== item.product.customizationMode) {
          return { error: "Your cart changed. Please review it and try again." };
        }
      }
      if (["fullName", "phone", "email", "addressLine1", "addressLine2", "city", "state", "pinCode", "country"].some(
        (field) => cart[field as keyof typeof cart] !== currentCart[field as keyof typeof currentCart]
      )) {
        return { error: "Your shipping information changed. Please review it and try again." };
      }
      if (!await isSavedCustomerAddress(userId, { ...currentCart, addressLine2: currentCart.addressLine2 ?? "" }, tx)) {
        return { error: "Please select a saved delivery address before starting payment." };
      }

      const pendingOrder = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),

        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,

        customerName: cart.fullName ?? "",
        customerEmail,
        customerPhone: cart.phone,

        shippingAddress,

        addressLine1: cart.addressLine1,
        addressLine2: cart.addressLine2,
        city: cart.city,
        state: cart.state,
        pinCode: cart.pinCode,
        country: cart.country,

        subtotal,
        shippingCost,
        totalAmount,

        user: {
          connect: {
            id: session.user.id,
          },
        },

        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            productName: item.product.name,
            productImage: item.product.imageUrl,
            quantity: item.quantity,
            unitPrice: item.productSizeVariant?.isActive
              ? item.productSizeVariant.price
              : item.product.basePrice,
            selectedSize: item.productSizeVariant?.isActive
              ? item.productSizeVariant.size
              : null,
            customizations: customizationForMode(
              item.product.customizationMode,
              item.customizations === null
                ? undefined
                : item.customizations as Prisma.InputJsonValue
            ),
            cartItemId: item.id,
            cartVariantId: item.productSizeVariantId,
            cartCustomizations: item.customizations === null
              ? Prisma.JsonNull
              : item.customizations as Prisma.InputJsonValue,
          })),
        },
      },
      });
      return { pendingOrder };
    });

    if ("error" in pendingResult) {
      return NextResponse.json({ error: pendingResult.error }, { status: 409 });
    }
    const { pendingOrder } = pendingResult;

    

    /*
     * 5. Create Razorpay order.
     *
     * The amount is calculated entirely on the server.
     */
    const razorpayStart = performance.now();

    try {
      const razorpayOrder =
        await razorpay.orders.create({
          amount: amountInPaise,
          currency: "INR",
          receipt: pendingOrder.id,
        });

      

      /*
       * 6. Store Razorpay order ID against
       *    our internal order.
       */
      const orderUpdateStart = performance.now();

      await prisma.order.update({
        where: {
          id: pendingOrder.id,
        },
        data: {
          razorpayOrderId: razorpayOrder.id,
        },
      });

      

      

      return NextResponse.json({
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        orderId: pendingOrder.id,
      });
    } catch (razorpayError) {
      /*
       * Razorpay creation failed.
       *
       * Keep the internal order as PENDING for
       * audit/debugging, but don't expose internal
       * error details to the client.
       */
      console.error(
        "Razorpay order creation failed:",
        razorpayError
      );

      

      return NextResponse.json(
        {
          error:
            "Unable to create payment order.",
        },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error(
      "Payment order creation failed:",
      error
    );

    

    return NextResponse.json(
      {
        error:
          "Unable to create payment order.",
      },
      { status: 500 }
    );
  }
}