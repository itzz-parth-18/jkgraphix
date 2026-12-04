import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import OrderCard from "@/components/customer/OrderCard";

export default async function CustomerOrdersPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: user.id, customerDeletedAt: null },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1816]">My Orders</h1>
      <p className="mt-2 text-sm text-[#6E625C]">Your order history and current status, all in one place.</p>
      {orders.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-[#EFE8E2] bg-white p-8 text-center sm:p-12">
          <ShoppingBag className="mx-auto text-[#A9978D]" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl font-semibold text-[#1F1816]">No orders yet</h2>
          <p className="mt-2 text-sm text-[#6E625C]">You haven&apos;t placed any orders yet.</p>
          <Link href="/shop" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#1F1816] px-6 text-sm font-semibold text-white hover:bg-[#322724]">Continue Shopping</Link>
        </div>
      ) : <div className="mt-7 space-y-3">{orders.map((order) => <OrderCard key={order.id} order={order} allowDelete />)}</div>}
    </div>
  );
}
