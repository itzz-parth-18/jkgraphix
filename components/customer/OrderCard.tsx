import type { Order, OrderItem } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import CustomerOrderDeleteButton from "./CustomerOrderDeleteButton";
import { orderStatusBadgeColor, orderStatusLabel } from "../orders/order-status";

type Props = {
  order: Order & { items: OrderItem[] };
  allowDelete?: boolean;
};

export default function OrderCard({ order, allowDelete = false }: Props) {
  const deleted = Boolean(order.adminDeletedAt);
  const item = order.items[0];
  return (
    <article className={`rounded-2xl border p-4 sm:p-5 ${deleted ? "border-[#E8DDD7] bg-[#F5F1EE]" : "border-[#EFE8E2] bg-white"}`}>
      <Link href={`/customer/orders/${order.id}`} className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89A84]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#8C7A72]">Order placed {order.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</p>
            <h3 className={`mt-1 break-all font-semibold text-[#1F1816] ${deleted ? "line-through" : ""}`}>{order.orderNumber}</h3>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${deleted ? "bg-[#F5E9E2] text-[#704B3E]" : orderStatusBadgeColor(order.status)}`}>{deleted ? "Deleted by Admin" : orderStatusLabel(order.status)}</span>
        </div>
        <div className={`mt-5 flex items-center gap-4 border-t border-[#EFE8E2] pt-4 ${deleted ? "opacity-55" : ""}`}>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F9F6F2]">
            {item?.productImage ? <Image src={item.productImage} alt={item.productName} width={64} height={64} unoptimized className="h-full w-full object-cover" /> : <ShoppingBag size={22} className="text-[#A9978D]" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#1F1816]">{item?.productName || "Order items"}</p>
            <p className="mt-1 text-sm text-[#6E625C]">{order.items.length} {order.items.length === 1 ? "item" : "items"}</p>
          </div>
          <div className="text-right">
            <p className="whitespace-nowrap text-sm font-semibold text-[#1F1816]">₹{Number(order.totalAmount).toFixed(2)}</p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#805C4E]">Details <ArrowRight size={14} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
      {deleted && allowDelete && <CustomerOrderDeleteButton orderId={order.id} />}
    </article>
  );
}
