import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { reconcileCapturedPayment, safeSignatureEqual } from "@/lib/payment-reconciliation";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret || !signature) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 400 });
    }

    const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
    if (!safeSignatureEqual(expected, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event: unknown = JSON.parse(rawBody);
    if (!event || typeof event !== "object") {
      return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
    }
    const payload = event as {
      event?: unknown;
      payload?: { payment?: { entity?: Record<string, unknown> } };
    };

    if (payload.event === "payment.captured") {
      const payment = payload.payload?.payment?.entity;
      if (
        !payment ||
        typeof payment.id !== "string" ||
        typeof payment.order_id !== "string" ||
        typeof payment.amount !== "number" ||
        typeof payment.currency !== "string" ||
        typeof payment.status !== "string"
      ) {
        return NextResponse.json({ error: "Invalid captured payment payload" }, { status: 400 });
      }

      await reconcileCapturedPayment({
        id: payment.id,
        order_id: payment.order_id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
      });
    }

    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
