"use client";

import { useState } from "react";
import Link from "next/link";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";

declare global {
  interface Window {
    Razorpay: any;
  }
}

type Props = {
  shippingSaved: boolean;
  shippingCost: number;
  name: string;
  email: string;
  phone: string;
};

export default function PaymentButton({
  shippingSaved,
  shippingCost,
  name,
  email,
  phone,
}: Props) {
  const { STORE_NAME } = useStoreSettings();
  const [paymentError, setPaymentError] = useState("");

  async function handlePayment() {
    if (!shippingSaved) {
      return;
    }
    setPaymentError("");

    /*
     * shippingCost is received from the checkout UI for consistency,
     * but it is NOT trusted for payment calculation.
     *
     * The server calculates the final shipping cost again from the
     * authenticated user's cart and saved PIN code.
     */
    if (!Number.isFinite(shippingCost) || shippingCost < 0) {
      return;
    }

    try {
      const response = await fetch(
        "/api/payment/create-order",
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        if (response.status !== 409) {
          window.location.href = "/checkout/failed";
          return;
        }

        const result = await response.json();
        setPaymentError(
          Array.isArray(result.validationErrors) && result.validationErrors.length > 0
            ? `${result.error} ${result.validationErrors.join(" ")} Remove the item and add it again with the required details.`
            : result.error ?? "Unable to start payment. Please update your cart and try again."
        );
        return;
      }

      const order = await response.json();

      console.log("Razorpay prefill:", {
        name,
        email,
        contact: phone,
      });

      const razorpay = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: STORE_NAME,
        description: "Order Payment",
        order_id: order.id,

        prefill: {
          name,
          email,
          contact: phone,
        },

        handler: async function (response: any) {
          const verifyResponse = await fetch(
            "/api/payment/verify",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(response),
            }
          );

          const result =
            await verifyResponse.json();

          if (result.success) {
            window.location.href =
              `/checkout/success?order=${result.orderNumber}`;
          } else {
            window.location.href =
              "/checkout/failed";
          }
        },

        theme: {
          color: "#1F1816",
        },
      });

      razorpay.open();
    } catch (error) {
      console.error(error);
      setPaymentError("Unable to start payment. Please try again.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handlePayment}
        disabled={!shippingSaved}
        className={`w-full rounded-xl px-6 py-3 text-white transition ${
          shippingSaved
            ? "bg-[#1F1816] hover:bg-[#2C2320]"
            : "cursor-not-allowed bg-gray-400"
        }`}
      >
        {shippingSaved
          ? "Proceed to Payment"
          : "Select a Delivery Address"}
      </button>
      {paymentError && (
        <div role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <p>{paymentError}</p>
          <Link href="/cart" className="mt-1 inline-block font-semibold underline">
            Review your cart
          </Link>
        </div>
      )}
    </>
  );
}