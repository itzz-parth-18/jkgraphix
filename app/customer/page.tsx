import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { ArrowRight, Heart, MapPin, Settings, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import OrderCard from "@/components/customer/OrderCard";

export const metadata: Metadata = {
  title: "Customer Dashboard",
  robots: { index: false, follow: false },
};

export default async function CustomerDashboardPage() {
  const session = await auth();
  const user = session?.user?.email
    ? await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true, name: true, email: true } })
    : null;
  const where = user ? { userId: user.id, customerDeletedAt: null } : null;
  const overview = where ? await Promise.all([
    prisma.order.count({ where }),
    prisma.order.count({ where: { ...where, adminDeletedAt: null, status: { in: ["PENDING", "CONFIRMED", "DESIGNING", "PRINTING", "SHIPPED"] } } }),
    prisma.order.count({ where: { ...where, adminDeletedAt: null, status: { in: ["DELIVERED", "COMPLETED"] } } }),
    prisma.order.findMany({ where, include: { items: true }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]) : null;
  const name = user?.name ?? session?.user?.name;
  const actions = [
    { href: "/customer/orders", label: "My Orders", description: "See your order history", icon: ShoppingBag },
    { href: "/customer/profile", label: "My Profile", description: "Update your details", icon: UserRound },
    { href: "/customer/addresses", label: "Addresses", description: "Manage delivery details", icon: MapPin },
    { href: "/customer/wishlist", label: "Wishlist", description: "See your saved products", icon: Heart },
    { href: "/customer/settings", label: "Settings", description: "View account information", icon: Settings },
  ];

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-[#EFE8E2] bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-serif text-3xl font-semibold text-[#1F1816]">Welcome back{name?.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ""}</h1>
            <p className="mt-2 break-all text-sm text-[#6E625C]">{user?.email ?? session?.user?.email}</p>
          </div>
          <Link href="/customer/profile" className="inline-flex min-h-11 items-center rounded-xl border border-[#E5DDD6] px-4 text-sm font-semibold text-[#1F1816] hover:bg-[#F9F6F2] focus-visible:outline-2 focus-visible:outline-[#C89A84]">Edit profile</Link>
        </div>
      </section>
      {overview ? <>
      <section aria-labelledby="overview-heading">
        <h2 id="overview-heading" className="font-serif text-xl font-semibold text-[#1F1816]">Order overview</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[{ label: "Total orders", value: overview[0] }, { label: "In progress", value: overview[1] }, { label: "Delivered or completed", value: overview[2] }].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-[#EFE8E2] bg-white p-5">
              <p className="text-sm text-[#6E625C]">{stat.label}</p>
              <p className="mt-2 text-2xl font-semibold text-[#1F1816]">{stat.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#8C7A72]">Total includes visible orders deleted by admin; progress counts exclude them and cancelled orders.</p>
      </section>
      <section aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-heading" className="font-serif text-xl font-semibold text-[#1F1816]">Recent orders</h2>
          <Link href="/customer/orders" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#805C4E] hover:text-[#1F1816]">View all <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {overview[3].length ? <div className="mt-3 space-y-3">{overview[3].map((order) => <OrderCard key={order.id} order={order} />)}</div> : (
          <div className="mt-3 rounded-2xl border border-[#EFE8E2] bg-white p-7 text-center">
            <ShoppingBag className="mx-auto text-[#A9978D]" aria-hidden="true" />
            <p className="mt-4 font-semibold text-[#1F1816]">No orders yet</p>
            <p className="mt-1 text-sm text-[#6E625C]">Your orders will appear here once you place one.</p>
            <Link href="/shop" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white hover:bg-[#322724]">Continue shopping</Link>
          </div>
        )}
      </section>
      </> : <p role="alert" className="rounded-2xl border border-[#EFE8E2] bg-white p-5 text-sm text-[#6E625C]">We couldn&apos;t load your account&apos;s order overview. Please sign in again.</p>}
      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="font-serif text-xl font-semibold text-[#1F1816]">Quick actions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {actions.map(({ href, label, description, icon: Icon }) => (
            <Link key={href} href={href} className="rounded-2xl border border-[#EFE8E2] bg-white p-5 transition-colors hover:border-[#C89A84] focus-visible:outline-2 focus-visible:outline-[#C89A84] motion-reduce:transition-none">
              <Icon size={20} className="text-[#A67966]" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-[#1F1816]">{label}</h3>
              <p className="mt-1 text-sm text-[#6E625C]">{description}</p>
            </Link>
          ))}
        </div>
        <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#805C4E] hover:text-[#1F1816]">Continue shopping <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
    </div>
  );
}
