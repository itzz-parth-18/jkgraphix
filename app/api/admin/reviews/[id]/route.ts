import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
    if (!body || typeof body !== "object" || !("hidden" in body) || typeof body.hidden !== "boolean") return NextResponse.json({ error: "A hidden boolean is required." }, { status: 400 });
    const { id } = await params;
    const updated = await prisma.review.updateMany({ where: { id, deletedAt: null }, data: { hiddenAt: body.hidden ? new Date() : null } });
    if (!updated.count) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to moderate review:", error);
    return NextResponse.json({ error: "Unable to update review." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await params;
    const deleted = await prisma.review.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), hiddenAt: null, rating: null, text: null },
    });
    if (!deleted.count) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete review:", error);
    return NextResponse.json({ error: "Unable to delete review." }, { status: 500 });
  }
}
