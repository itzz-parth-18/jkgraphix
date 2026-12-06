"use client";

import { useState, useEffect } from "react";
import {
  Search, Filter, Eye, Trash2, User, Phone, Mail, FileText, MessageCircle
} from "lucide-react";
import { getAdminOrderList } from "@/lib/admin-order-list";
import { whatsappLink } from "@/lib/whatsapp";

function ConsultationWhatsApp({ number, productName }: { number: string; productName?: string }) {
  const link = whatsappLink(number);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="font-bold text-green-900 text-base">{productName ? `${productName}: ` : ""}{number}</p>
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Open WhatsApp for ${number}`} className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-green-800">
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
        </a>
      )}
    </div>
  );
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "DESIGNING"
  | "PRINTING"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED";

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  productName: string;
  category: string | { name?: string };
  amount: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  date: string;
  createdAt: string;
  customization: {
    photos: string[];
    customName?: string;
    customMessage?: string;
    notes?: string;
    deliveryDate?: string;
  };
  internalNotes: string[];
}

export interface Consultation {
  id: string;
  orderNumber?: string;
  customerName: string;
  phone: string;
  email: string;
  whatsappNumber?: string;
  consultationContacts?: Array<{ productName: string; whatsappNumber: string }>;
  productName: string;
  category: string | { name?: string };
  description: string;
  referenceImages: string[];
  budget?: string;
  preferredDeliveryDate?: string;
  additionalNotes?: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  amount: number;
  date: string;
  createdAt: string;
  internalNotes: string[];
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  // Selected item modals
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/admin/orders");
      const text = await res.text();
      
      if (!res.ok) {
        throw new Error(`Orders API failed: ${res.status} - ${text}`);
      }

      const data = JSON.parse(text);
      setOrders(data.orders || []);
      setConsultations(data.consultations || []);
    } catch (error) {
      console.error("Failed to load orders data:", error);
      alert("Failed to load orders.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (id: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setOrders(orders.map(o => o.id === id ? { ...o, orderStatus: newStatus } : o));
        setConsultations(consultations.map(c => c.id === id ? { ...c, orderStatus: newStatus } : c));
        
        if (selectedOrder && selectedOrder.id === id) {
          setSelectedOrder({ ...selectedOrder, orderStatus: newStatus });
        }
        if (selectedConsultation && selectedConsultation.id === id) {
          setSelectedConsultation({ ...selectedConsultation, orderStatus: newStatus });
        }
      } else {
        alert("Failed to update status");
      }
    } catch (error) {
      alert("Failed to update status");
    }
  };

  const handleUpdatePaymentStatus = async (id: string, newPaymentStatus: PaymentStatus) => {
    try {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: newPaymentStatus }),
      });
      if (res.ok) {
        setOrders(orders.map(o => o.id === id ? { ...o, paymentStatus: newPaymentStatus } : o));
        setConsultations(consultations.map(c => c.id === id ? { ...c, paymentStatus: newPaymentStatus } : c));
        
        if (selectedOrder && selectedOrder.id === id) {
          setSelectedOrder({ ...selectedOrder, paymentStatus: newPaymentStatus });
        }
        if (selectedConsultation && selectedConsultation.id === id) {
          setSelectedConsultation({ ...selectedConsultation, paymentStatus: newPaymentStatus });
        }
      } else {
        alert("Failed to update payment status");
      }
    } catch (error) {
      alert("Failed to update payment status");
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm("Remove this order from the admin list? Its order history will be preserved.")) return;
    try {
      const res = await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
      if (res.ok) {
        setOrders(orders.filter(o => o.id !== id));
        setConsultations(consultations.filter(c => c.id !== id));
        setSelectedOrder(null);
        setSelectedConsultation(null);
      } else {
        alert("Failed to remove order");
      }
    } catch (error) {
      alert("Failed to delete order");
    }
  };

  const filteredOrders = getAdminOrderList(orders, consultations, searchQuery, statusFilter, paymentFilter);

  // Helper to extract category name safely
  const getCategoryName = (category: string | { name?: string } | undefined) => {
    if (!category) return "";
    if (typeof category === "string") return category;
    return category.name || "";
  };

  return (
    <div className="space-y-8 p-4 sm:p-6 md:p-8 bg-[#F9F6F2] min-h-screen text-[#2C2320]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#1F1816]">Orders & Consultations</h1>
          <p className="text-sm text-[#6E625C]">Manage direct customer orders and bespoke design requests.</p>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EFE8E2] shadow-sm flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="relative w-full lg:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C7A72]" />
          <input
            type="text"
            placeholder="Search by customer name, phone, order number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#F9F6F2] border border-[#EFE8E2] rounded-xl text-sm focus:outline-none focus:border-[#C89A84]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6E625C]">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#F9F6F2] border border-[#EFE8E2] px-3 py-2 rounded-xl text-xs font-medium text-[#2C2320] focus:outline-none focus:border-[#C89A84]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="DESIGNING">Designing</option>
            <option value="PRINTING">In Production</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="bg-[#F9F6F2] border border-[#EFE8E2] px-3 py-2 rounded-xl text-xs font-medium text-[#2C2320] focus:outline-none focus:border-[#C89A84]"
          >
            <option value="ALL">All Payments</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      {/* Orders and consultation orders */}
        <div className="bg-white rounded-2xl border border-[#EFE8E2] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9F6F2]/60 border-b border-[#EFE8E2] text-xs font-semibold text-[#6E625C] uppercase tracking-wider">
                  <th className="py-4 px-6">Order Number</th>
                  <th className="py-4 px-6">Customer</th>
                  <th className="py-4 px-6">Product</th>
                  <th className="py-4 px-6">Amount</th>
                  <th className="py-4 px-6">Payment</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8E2] text-sm">
                {loading ? (
                  <tr><td colSpan={8} className="py-12 text-center text-[#6E625C]">Loading orders...</td></tr>
                ) : filteredOrders.length === 0 ? (
                  <tr><td colSpan={8} className="py-12 text-center text-[#6E625C]">No orders found.</td></tr>
                ) : (
                  filteredOrders.map((entry) => {
                    const order = entry.record;
                    return (
                    <tr key={order.id} className="hover:bg-[#F9F6F2]/40 transition">
                      <td className="py-4 px-6 font-semibold text-[#1F1816]">
                        {order.orderNumber || order.id}
                        {entry.kind === "consultation" && <span className="ml-2 inline-flex rounded-lg bg-[#F5E9E2] px-2 py-1 text-xs font-medium text-[#704B3E]">Consultation</span>}
                      </td>
                      <td className="py-4 px-6">
                        <p className="font-medium text-[#1F1816]">{order.customerName}</p>
                        <p className="text-xs text-[#6E625C]">{order.phone}</p>
                      </td>
                      <td className="py-4 px-6">
                        <p className="font-medium text-[#2C2320]">{order.productName}</p>
                        <p className="text-xs text-[#6E625C]">{getCategoryName(order.category)}</p>
                      </td>
                      <td className="py-4 px-6 font-semibold text-[#1F1816]">₹{order.amount.toLocaleString("en-IN")}</td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${
                          order.paymentStatus === "PAID" ? "bg-emerald-50 text-emerald-800" :
                          order.paymentStatus === "PENDING" ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-gray-700"
                        }`}>
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <select
                          value={order.orderStatus}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                          className="bg-[#F9F6F2] border border-[#EFE8E2] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#2C2320] focus:outline-none focus:border-[#C89A84]"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="CONFIRMED">Confirmed</option>
                          <option value="DESIGNING">Designing</option>
                          <option value="PRINTING">In Production</option>
                          <option value="SHIPPED">Shipped</option>
                          <option value="DELIVERED">Delivered</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </td>
                      <td className="py-4 px-6 text-xs text-[#6E625C]">{order.date}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => entry.kind === "order" ? setSelectedOrder(entry.record) : setSelectedConsultation(entry.record)}
                            className="p-2 rounded-lg bg-[#F9F6F2] hover:bg-[#EFE8E2] text-[#6E625C] hover:text-[#1F1816] transition"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                            title="Delete Order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 space-y-6 break-words shadow-xl border border-[#EFE8E2] my-8 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-[#EFE8E2] pb-4">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#1F1816]">Order Details: {selectedOrder.orderNumber || selectedOrder.id}</h3>
                <p className="text-xs text-[#6E625C]">Placed on {selectedOrder.date}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#F9F6F2] hover:bg-[#EFE8E2] text-[#6E625C]"
              >
                Close
              </button>
            </div>

            {/* Customer Information */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Customer Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-[#2C2320]"><User className="w-4 h-4 text-[#8C7A72]" /> {selectedOrder.customerName}</div>
                <div className="flex items-center gap-2 text-[#2C2320]"><Phone className="w-4 h-4 text-[#8C7A72]" /> {selectedOrder.phone}</div>
                <div className="flex items-center gap-2 text-[#2C2320]"><Mail className="w-4 h-4 text-[#8C7A72]" /> {selectedOrder.email}</div>
                <div className="flex items-center gap-2 text-[#2C2320] sm:col-span-2"><FileText className="w-4 h-4 text-[#8C7A72]" /> {selectedOrder.address}</div>
              </div>
            </div>

            {/* Product & Payment */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Product & Payment</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div><span className="text-[#6E625C] text-xs">Product:</span> <p className="font-semibold text-[#1F1816]">{selectedOrder.productName}</p></div>
                <div><span className="text-[#6E625C] text-xs">Category:</span> <p className="font-semibold text-[#1F1816]">{getCategoryName(selectedOrder.category)}</p></div>
                <div><span className="text-[#6E625C] text-xs">Amount:</span> <p className="font-semibold text-[#1F1816]">₹{selectedOrder.amount.toLocaleString("en-IN")}</p></div>
                <div>
                  <span className="text-[#6E625C] text-xs">Payment Status:</span>
                  <select
                    value={selectedOrder.paymentStatus}
                    onChange={(e) => handleUpdatePaymentStatus(selectedOrder.id, e.target.value as PaymentStatus)}
                    className="w-full mt-1 bg-white border border-[#EFE8E2] px-3 py-1.5 rounded-lg text-xs font-medium text-[#2C2320]"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Customization Details */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Customization Details</h4>
              <div className="space-y-2 text-sm">
                {selectedOrder.customization.customName && <p><strong className="text-[#6E625C]">Custom Name:</strong> {selectedOrder.customization.customName}</p>}
                {selectedOrder.customization.customMessage && <p><strong className="text-[#6E625C]">Custom Message:</strong> {selectedOrder.customization.customMessage}</p>}
                {selectedOrder.customization.notes && <p><strong className="text-[#6E625C]">Additional Notes:</strong> {selectedOrder.customization.notes}</p>}
                {selectedOrder.customization.deliveryDate && <p><strong className="text-[#6E625C]">Requested Delivery Date:</strong> {selectedOrder.customization.deliveryDate}</p>}
                
                {selectedOrder.customization.photos?.length > 0 ? (
                  <div>
                    <strong className="text-[#6E625C] text-xs block mb-2">Uploaded Photos:</strong>
                    <div className="flex gap-2 flex-wrap">
                      {selectedOrder.customization.photos.map((photo, i) => (
                        <a key={i} href={photo} target="_blank" rel="noreferrer" className="h-16 w-16 rounded-lg border border-[#EFE8E2] overflow-hidden block">
                          <img src={photo} alt="Upload" className="h-full w-full object-cover" />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : !selectedOrder.customization.customName && !selectedOrder.customization.customMessage && !selectedOrder.customization.notes ? (
                  <p className="text-xs text-[#8C7A72] italic">No photos or extra customizations were provided for this order.</p>
                ) : null}
              </div>
            </div>

            {/* Timeline & Status */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Timeline & Status Progression</h4>
              <select
                value={selectedOrder.orderStatus}
                onChange={(e) => handleUpdateOrderStatus(selectedOrder.id, e.target.value as OrderStatus)}
                className="w-full bg-white border border-[#EFE8E2] px-3 py-2 rounded-xl text-sm font-semibold text-[#1F1816]"
              >
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="DESIGNING">Designing</option>
                <option value="PRINTING">In Production</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

          </div>
        </div>
      )}

      {/* CONSULTATION DETAILS MODAL */}
      {selectedConsultation && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 space-y-6 break-words shadow-xl border border-[#EFE8E2] my-8 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-[#EFE8E2] pb-4">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#1F1816]">Consultation Order: {selectedConsultation.orderNumber || selectedConsultation.id}</h3>
                <p className="text-xs text-[#6E625C]">Submitted on {selectedConsultation.date}</p>
              </div>
              <button
                onClick={() => setSelectedConsultation(null)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#F9F6F2] hover:bg-[#EFE8E2] text-[#6E625C]"
              >
                Close
              </button>
            </div>

            {/* Customer Information */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Customer Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-[#2C2320]"><User className="w-4 h-4 text-[#8C7A72]" /> {selectedConsultation.customerName}</div>
                <div className="flex items-center gap-2 text-[#2C2320]"><Phone className="w-4 h-4 text-[#8C7A72]" /> {selectedConsultation.phone}</div>
                <div className="flex items-center gap-2 text-[#2C2320] sm:col-span-2"><Mail className="w-4 h-4 text-[#8C7A72]" /> {selectedConsultation.email}</div>
              </div>
            </div>

            {/* Product & Payment */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Product & Payment</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div><span className="text-[#6E625C] text-xs">Product:</span> <p className="font-semibold text-[#1F1816]">{selectedConsultation.productName}</p></div>
                <div><span className="text-[#6E625C] text-xs">Category:</span> <p className="font-semibold text-[#1F1816]">{getCategoryName(selectedConsultation.category)}</p></div>
                <div><span className="text-[#6E625C] text-xs">Amount:</span> <p className="font-semibold text-[#1F1816]">₹{selectedConsultation.amount?.toLocaleString("en-IN") || 0}</p></div>
                <div>
                  <span className="text-[#6E625C] text-xs">Payment Status:</span>
                  <select
                    value={selectedConsultation.paymentStatus}
                    onChange={(e) => handleUpdatePaymentStatus(selectedConsultation.id, e.target.value as PaymentStatus)}
                    className="w-full mt-1 bg-white border border-[#EFE8E2] px-3 py-1.5 rounded-lg text-xs font-medium text-[#2C2320]"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Project Information */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Consultation Details</h4>
              <div className="space-y-2 text-sm">
                <div className="bg-green-50 border border-green-100 p-2.5 rounded-lg mb-3">
                  <span className="text-green-800 text-xs font-semibold uppercase tracking-wider">Provided WhatsApp Number:</span>
                  {selectedConsultation.consultationContacts?.length ? (
                    selectedConsultation.consultationContacts.map((contact, index) => (
                      <ConsultationWhatsApp key={index} productName={contact.productName} number={contact.whatsappNumber} />
                    ))
                  ) : (
                    <ConsultationWhatsApp number={selectedConsultation.whatsappNumber || selectedConsultation.phone || "Not provided"} />
                  )}
                </div>
                
                <div><span className="text-[#6E625C] text-xs">Description / Notes:</span> <p className="text-[#2C2320]">{selectedConsultation.description}</p></div>
                {selectedConsultation.budget && <div><span className="text-[#6E625C] text-xs">Budget:</span> <p className="font-semibold text-[#1F1816]">{selectedConsultation.budget}</p></div>}
                {selectedConsultation.preferredDeliveryDate && <div><span className="text-[#6E625C] text-xs">Preferred Date:</span> <p className="font-semibold text-[#1F1816]">{selectedConsultation.preferredDeliveryDate}</p></div>}
                {selectedConsultation.referenceImages?.length > 0 && (
                  <div>
                    <strong className="text-[#6E625C] text-xs block mb-2">Uploaded Reference Images:</strong>
                    <div className="flex gap-2 flex-wrap">
                      {selectedConsultation.referenceImages.map((img, i) => (
                        <a key={i} href={img} target="_blank" rel="noreferrer" className="h-16 w-16 rounded-lg border border-[#EFE8E2] overflow-hidden block">
                          <img src={img} alt="Ref" className="h-full w-full object-cover" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Order Status */}
            <div className="space-y-3 bg-[#F9F6F2]/50 p-4 rounded-xl border border-[#EFE8E2]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E625C]">Order Status</h4>
              <select
                value={selectedConsultation.orderStatus}
                onChange={(e) => handleUpdateOrderStatus(selectedConsultation.id, e.target.value as OrderStatus)}
                className="w-full bg-white border border-[#EFE8E2] px-3 py-2 rounded-xl text-sm font-semibold text-[#1F1816]"
              >
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="DESIGNING">Designing</option>
                <option value="PRINTING">In Production</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}