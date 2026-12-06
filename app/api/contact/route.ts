import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

import { consumeRateLimit } from "@/lib/rate-limit";

function getClientIp(request: Request) {
  return request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);

    if (!(await consumeRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000))) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    if (name.length > 100) {
      recordAttempt(ip);

      return NextResponse.json(
        { error: "Name is too long." },
        { status: 400 }
      );
    }

    if (email.length > 254) {
      recordAttempt(ip);

      return NextResponse.json(
        { error: "Email address is too long." },
        { status: 400 }
      );
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      recordAttempt(ip);

      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      recordAttempt(ip);

      return NextResponse.json(
        { error: "Message is too long." },
        { status: 400 }
      );
    }

    await prisma.contactInquiry.create({
  data: {
    name,
    email,
    message,
  },
});

revalidatePath("/admin/inquiries");

return NextResponse.json(
  { success: true },
  { status: 201 }
);
  } catch (error) {
    console.error(
      "Failed to save contact inquiry:",
      error
    );

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}