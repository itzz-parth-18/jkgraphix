import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const reviews = await prisma.review.findMany({
      where: { deletedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, rating: true, text: true, hiddenAt: true, createdAt: true, product: { select: { name: true, slug: true } }, user: { select: { name: true, email: true } } },
    });
    return NextResponse.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load reviews for moderation:", error);
    return NextResponse.json({ error: "Unable to load reviews." }, { status: 500 });
  }
}
