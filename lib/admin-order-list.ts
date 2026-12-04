type OrderSummary = {
  id: string;
  orderNumber?: string;
  customerName: string;
  phone: string;
  productName: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
};

export function getAdminOrderList<Order extends OrderSummary, Consultation extends OrderSummary>(
  orders: Order[],
  consultations: Consultation[],
  search: string,
  status: string,
  payment: string,
) {
  const query = search.toLowerCase();
  return [
    ...orders.map((record) => ({ kind: "order" as const, record })),
    ...consultations.map((record) => ({ kind: "consultation" as const, record })),
  ].filter(({ record }) => {
    const matchesSearch = record.customerName.toLowerCase().includes(query) ||
      record.phone.includes(search) ||
      (record.orderNumber?.toLowerCase().includes(query) ?? false) ||
      record.id.toLowerCase().includes(query) ||
      record.productName.toLowerCase().includes(query);
    return matchesSearch &&
      (status === "ALL" || record.orderStatus === status) &&
      (payment === "ALL" || record.paymentStatus === payment);
  }).sort((a, b) => Date.parse(b.record.createdAt) - Date.parse(a.record.createdAt));
}
