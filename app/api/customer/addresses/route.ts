import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCustomerId } from "@/lib/customer-auth";
import { addressKey, importOrderAddresses, parseAddress } from "@/lib/customer-addresses";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await importOrderAddresses(userId);
    const addresses = await prisma.savedAddress.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
    return NextResponse.json({ addresses });
  } catch (error) {
    console.error("Failed to load customer addresses:", error);
    return NextResponse.json({ error: "Unable to load addresses." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body: unknown = await request.json();
    const address = parseAddress(body);
    if (!address) return NextResponse.json({ error: "Please provide a complete address, valid email, 10-digit phone and 6-digit PIN." }, { status: 400 });
    await importOrderAddresses(userId);
    const saved = await prisma.savedAddress.create({ data: { userId, ...address, addressKey: addressKey(address) } });
    return NextResponse.json({ address: saved }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "This address is already saved." }, { status: 409 });
    console.error("Failed to save customer address:", error);
    return NextResponse.json({ error: "Unable to save address." }, { status: 500 });
  }
}
