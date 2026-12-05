import type { OrderStatus } from "@prisma/client";

export function orderStatusLabel(status: OrderStatus): string {
  return status === "PRINTING" ? "IN PRODUCTION" : status.replaceAll("_", " ");
}

export function orderStatusBadgeColor(status: OrderStatus): string {
  if (status === "PENDING") return "bg-[#F5E9E2] text-[#704B3E]";
  if (status === "CANCELLED") return "bg-red-50 text-red-700";
  return "bg-green-50 text-green-700";
}
