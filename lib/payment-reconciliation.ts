import crypto from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { lockCart, lockCartItems } from "@/lib/cart-variant-lock";

type CapturedPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
};

export function safeSignatureEqual(expected: string, received: string) {
  if (!/^[a-f0-9]{64}$/i.test(expected) || !/^[a-f0-9]{64}$/i.test(received)) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");

  return (
    expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export async function reconcileCapturedPayment(
  payment: CapturedPayment,
  signature?: string
) {
  if (!payment.id || !payment.order_id || payment.status !== "captured") {
    throw new Error("Invalid captured payment.");
  }

  return prisma.$transaction(
    async (tx) => {
      // razorpayOrderId is intentionally not unique in the current schema.
      // Reject ambiguous matches rather than relying on findUnique().
      const matchingOrders = await tx.order.findMany({
        where: { razorpayOrderId: payment.order_id },
        include: { items: true },
        take: 2,
      });

      if (matchingOrders.length === 0) {
        throw new Error("No internal order is linked to this Razorpay order.");
      }

      if (matchingOrders.length > 1) {
        throw new Error("Multiple internal orders are linked to this Razorpay order.");
      }

      const order = matchingOrders[0];

      if (
        payment.amount !== Math.round(Number(order.totalAmount) * 100) ||
        payment.currency !== "INR"
      ) {
        throw new Error("Captured payment amount or currency mismatch.");
      }

      await tx.$queryRaw`
        SELECT "id"
        FROM "Order"
        WHERE "id" = ${order.id}
        FOR UPDATE
      `;

      const current = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true },
      });

      if (current.razorpayOrderId !== payment.order_id) {
        throw new Error("Provider order ID mismatch.");
      }

      if (current.razorpayPaymentId) {
        if (
          current.razorpayPaymentId !== payment.id ||
          current.paymentStatus !== PaymentStatus.PAID
        ) {
          throw new Error("Order already has a different or inconsistent payment.");
        }

        return current;
      }

      const paymentAlreadyUsed = await tx.order.findFirst({
        where: {
          razorpayPaymentId: payment.id,
          NOT: { id: current.id },
        },
        select: { id: true },
      });

      if (paymentAlreadyUsed) {
        throw new Error("This Razorpay payment is already linked to another order.");
      }

      const paid = await tx.order.update({
        where: { id: current.id },
        data: {
          paymentStatus: PaymentStatus.PAID,
          razorpayPaymentId: payment.id,
          ...(signature ? { razorpaySignature: signature } : {}),
        },
      });

      // If legacy order items lack cart identity, do not risk deleting unrelated cart items.
      if (!current.userId || current.items.some((item) => !item.cartItemId)) {
        return paid;
      }

      const cart = await tx.cart.findUnique({
        where: { userId: current.userId },
      });

      if (!cart) return paid;

      await lockCart(tx, cart.id);
      await lockCartItems(tx, cart.id);

      for (const purchased of current.items) {
        if (!purchased.cartItemId) continue;

        const cartItem = await tx.cartItem.findFirst({
          where: {
            id: purchased.cartItemId,
            cartId: cart.id,
          },
        });

        if (
          !cartItem ||
          cartItem.productId !== purchased.productId ||
          cartItem.productSizeVariantId !== purchased.cartVariantId ||
          !isDeepStrictEqual(
            cartItem.customizations,
            purchased.cartCustomizations
          )
        ) {
          continue;
        }

        const remaining = cartItem.quantity - purchased.quantity;

        if (remaining > 0) {
          await tx.cartItem.update({
            where: { id: cartItem.id },
            data: { quantity: remaining },
          });
        } else {
          await tx.cartItem.delete({
            where: { id: cartItem.id },
          });
        }
      }

      // Keep the customer's saved shipping details. They are reusable account data,
      // not merely temporary cart contents.
      return paid;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}
