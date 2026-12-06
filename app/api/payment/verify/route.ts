import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PaymentStatus } from "@prisma/client";
import { razorpay } from "@/lib/razorpay";
import {
  reconcileCapturedPayment,
  safeSignatureEqual,
} from "@/lib/payment-reconciliation";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid payment verification data." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;
    const orderId = data.razorpay_order_id;
    const paymentId = data.razorpay_payment_id;
    const signature = data.razorpay_signature;

    if (
      typeof orderId !== "string" ||
      orderId.length === 0 ||
      orderId.length > 100 ||
      typeof paymentId !== "string" ||
      paymentId.length === 0 ||
      paymentId.length > 100 ||
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(signature)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid payment verification data." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        razorpayOrderId: orderId,
        userId: session.user.id,
      },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        paymentStatus: true,
        razorpayPaymentId: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Payment order not found." },
        { status: 404 }
      );
    }

    // A repeated callback is successful only for the exact payment already recorded.
    if (order.paymentStatus === PaymentStatus.PAID) {
      if (order.razorpayPaymentId !== paymentId) {
        return NextResponse.json(
          { success: false, message: "This order was paid using a different payment." },
          { status: 409 }
        );
      }

      return NextResponse.json({
        success: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      console.error("Razorpay secret is not configured.");
      return NextResponse.json(
        {
          success: false,
          message: "Payment verification is temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    if (!safeSignatureEqual(expected, signature)) {
      return NextResponse.json(
        { success: false, message: "Invalid payment signature." },
        { status: 400 }
      );
    }

    const payment = await razorpay.payments.fetch(paymentId);

    if (payment.order_id !== orderId) {
      return NextResponse.json(
        { success: false, message: "Payment does not belong to this order." },
        { status: 400 }
      );
    }

    if (
      Number(payment.amount) !== Math.round(Number(order.totalAmount) * 100) ||
      payment.currency !== "INR"
    ) {
      return NextResponse.json(
        { success: false, message: "Payment amount or currency mismatch." },
        { status: 400 }
      );
    }

    if (payment.status !== "captured") {
      return NextResponse.json(
        { success: false, message: "Payment has not been captured yet." },
        { status: 409 }
      );
    }

    const paid = await reconcileCapturedPayment(
      {
        id: payment.id,
        order_id: payment.order_id,
        amount: Number(payment.amount),
        currency: payment.currency,
        status: payment.status,
      },
      signature
    );

    return NextResponse.json({
      success: true,
      orderId: paid.id,
      orderNumber: paid.orderNumber,
    });
  } catch (error) {
    console.error("Payment verification failed:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Payment verification failed. If money was deducted, contact support before retrying.",
      },
      { status: 500 }
    );
  }
}
