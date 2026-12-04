import { NextResponse } from "next/server";
import { getCustomerId } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { parseReview } from "@/lib/reviews";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
    const review = parseReview(body);
    if (!review) return NextResponse.json({ error: "Provide a rating from 1 to 5. Review text is optional (up to 2000 characters)." }, { status: 400 });
    const { id } = await params;
    const data = body && typeof body === "object" && "text" in body ? review : { rating: review.rating };
    const updated = await prisma.review.updateMany({ where: { id, userId, deletedAt: null }, data });
    if (!updated.count) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to update review:", error);
    return NextResponse.json({ error: "Unable to update review." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const deleted = await prisma.review.deleteMany({ where: { id, userId, deletedAt: null } });
    if (!deleted.count) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete review:", error);
    return NextResponse.json({ error: "Unable to delete review." }, { status: 500 });
  }
}
