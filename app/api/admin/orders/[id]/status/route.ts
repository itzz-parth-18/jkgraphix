import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  OrderStatus,
  PaymentStatus,
} from "@prisma/client";

type Params = Promise<{
  id: string;
}>;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Params }
) {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401 }
    );
  }

  const user = await prisma.user.findUnique({
    where: {
      email: session.user.email,
    },
  });

  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { message: "Forbidden" },
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const status = body.status;
    const paymentStatus = body.paymentStatus;
    if (
      (!status && !paymentStatus) ||
      (status !== undefined && !Object.values(OrderStatus).includes(status)) ||
      (paymentStatus !== undefined && !Object.values(PaymentStatus).includes(paymentStatus))
    ) {
      return NextResponse.json({ message: "Invalid status" }, { status: 400 });
    }

    const order = await prisma.order.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(paymentStatus && { paymentStatus }),
      },
    });
    return NextResponse.json(order);
  } catch (error) {
    console.error("Failed to update order status:", error);
    return NextResponse.json({ message: "Failed to update order status" }, { status: 500 });
  }
}