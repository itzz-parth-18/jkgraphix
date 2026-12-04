"use client";

import { useCallback, useState } from "react";
import ShippingForm from "./ShippingForm";
import OrderSummary from "./OrderSummary";
import type { AddressValues } from "@/components/customer/address-types";

type Props = {
  cart: any;
};

export default function CheckoutClient({
  cart,
}: Props) {
  const [shippingSaved, setShippingSaved] = useState(false);
  const [shippingCost, setShippingCost] = useState<number | null>(null);
  const [savedContact, setSavedContact] = useState<Pick<AddressValues, "fullName" | "email" | "phone"> | null>(null);

  const handleShippingSaved = useCallback((cost: number, contact: AddressValues) => {
    setShippingCost(cost);
    setSavedContact(contact);
    setShippingSaved(true);
  }, []);

  const handleShippingChanged = useCallback(() => setShippingSaved(false), []);

  return (
    <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:gap-8">
      {/* Shipping */}
      <div className="rounded-2xl border border-[#EFE8E2] bg-white p-4 shadow-sm sm:p-6 lg:col-span-2 lg:p-8">
        <ShippingForm
          cart={cart}
          onSaved={handleShippingSaved}
          onChanged={handleShippingChanged}
        />
      </div>

      {/* Order Summary */}
      <div className="rounded-2xl border border-[#EFE8E2] bg-white p-4 shadow-sm sm:p-6 lg:p-8">
        <OrderSummary
          cart={cart}
          shippingSaved={shippingSaved}
          shippingCost={shippingCost}
          savedContact={savedContact}
        />
      </div>
    </div>
  );
}