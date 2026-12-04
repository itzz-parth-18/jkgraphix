import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCustomerId } from "@/lib/customer-auth";
import { addressKey, parseAddress } from "@/lib/customer-addresses";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const address = parseAddress(await request.json());
    if (!address) return NextResponse.json({ error: "Please provide a complete address, valid email, 10-digit phone and 6-digit PIN." }, { status: 400 });
    const { id } = await params;
    const updated = await prisma.savedAddress.updateMany({ where: { id, userId }, data: { ...address, addressKey: addressKey(address) } });
    if (!updated.count) return NextResponse.json({ error: "Address not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "This address is already saved." }, { status: 409 });
    console.error("Failed to update customer address:", error);
    return NextResponse.json({ error: "Unable to update address." }, { status: 500 });
  }
}

export async function PATCH(_request: Request, { params }: Context) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const exists = await prisma.savedAddress.findFirst({ where: { id, userId }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: "Address not found." }, { status: 404 });
    await prisma.$transaction(async (tx) => {
      await tx.savedAddress.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
      await tx.savedAddress.update({ where: { id, userId }, data: { isDefault: true } });
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to set default address:", error);
    return NextResponse.json({ error: "Unable to set default address. Please try again." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const deleted = await prisma.savedAddress.deleteMany({ where: { id, userId } });
    if (!deleted.count) return NextResponse.json({ error: "Address not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete customer address:", error);
    return NextResponse.json({ error: "Unable to delete address." }, { status: 500 });
  }
}
