import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getCustomerId() {
  const session = await auth();
  if (!session?.user?.email || session.user.role !== "CUSTOMER") return null;
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, role: true },
  });
  return user?.role === "CUSTOMER" ? user.id : null;
}
