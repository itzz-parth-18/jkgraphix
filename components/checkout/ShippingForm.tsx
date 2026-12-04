"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Check, MapPin, Plus, ShieldCheck } from "lucide-react";
import { addressFields, emptyAddress, type AddressValues, type SavedAddress } from "@/components/customer/address-types";
import { initialShippingAddress, isCompleteAddress } from "./shipping-address";
import { createShippingQueue } from "./shipping-queue";

type Props = {
  cart: Partial<Record<keyof AddressValues, string | null>> | null;
  onSaved: (shippingCost: number, address: AddressValues) => void;
  onChanged: () => void;
};

export default function ShippingForm({ cart, onSaved, onChanged }: Props) {
  const { data: session } = useSession();
  const [form, setForm] = useState<AddressValues>(() => ({
    fullName: cart?.fullName ?? "",
    phone: cart?.phone ?? "",
    email: cart?.email ?? "",
    addressLine1: cart?.addressLine1 ?? "",
    addressLine2: cart?.addressLine2 ?? "",
    city: cart?.city ?? "",
    state: cart?.state ?? "",
    pinCode: cart?.pinCode ?? "",
    country: cart?.country ?? "India",
  }));
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selected, setSelected] = useState<SavedAddress | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [syncAttempt, setSyncAttempt] = useState(0);
  const saveInProgress = useRef(false);
  const [shippingQueue] = useState(createShippingQueue);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/addresses", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data: { addresses?: SavedAddress[]; error?: string } = await response.json();
        if (!response.ok || !data.addresses) throw new Error(data.error || "Unable to load saved addresses.");
        if (controller.signal.aborted) return;
        setAddresses(data.addresses);
        const initial = initialShippingAddress(data.addresses);
        setSelected(initial);
        setSyncing(Boolean(initial && isCompleteAddress(initial)));
        setShowForm(!initial);
        setError("");
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          console.error("Saved address loading failed:", cause);
          setError(cause instanceof Error ? cause.message : "Unable to load saved addresses.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoadingAddresses(false); });
    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    if (!selected || !isCompleteAddress(selected)) return;
    const address = selected;
    return shippingQueue.enqueue(
      async () => {
        const response = await fetch("/api/checkout/shipping", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(address),
        });
        const result: { shippingCost?: number; error?: string; message?: string; validationErrors?: string[] } = await response.json();
        if (!response.ok) {
          throw new Error(result.validationErrors?.length
            ? `${result.error} ${result.validationErrors.join(" ")} Remove the item and add it again with the required details.`
            : result.error || result.message || "Unable to update shipping.");
        }
        if (typeof result.shippingCost !== "number" || !Number.isFinite(result.shippingCost) || result.shippingCost < 0) {
          throw new Error("Unable to calculate shipping. Please try again.");
        }
        return result.shippingCost;
      },
      (cost) => {
        onSaved(cost, address);
        setSyncing(false);
      },
      (cause) => {
        console.error("Shipping update failed:", cause);
        setError(cause instanceof Error ? cause.message : "Unable to update shipping.");
        setSyncing(false);
      },
    );
  }, [selected, syncAttempt, onSaved, shippingQueue]);

  const chooseAddress = useCallback((address: SavedAddress) => {
    shippingQueue.invalidate();
    onChanged();
    setError("");
    setMessage("");
    setShowForm(false);
    setSelected(address);
    setSyncing(isCompleteAddress(address));
  }, [onChanged, shippingQueue]);

  function openForm() {
    shippingQueue.invalidate();
    onChanged();
    setSelected(null);
    setSyncing(false);
    setError("");
    setMessage("");
    setForm({ ...emptyAddress, email: cart?.email ?? session?.user?.email ?? "" });
    setShowForm(true);
  }

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveInProgress.current) return;
    if (!isCompleteAddress(form)) {
      setError("Please provide a complete address, valid email, 10-digit phone and 6-digit PIN.");
      return;
    }
    saveInProgress.current = true;
    setSavingAddress(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/customer/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data: { address?: SavedAddress; error?: string } = await response.json();
      if (!response.ok || !data.address) throw new Error(data.error || "Unable to save address.");
      const savedAddress = data.address;
      setAddresses((current) => [savedAddress, ...current]);
      chooseAddress(savedAddress);
      setMessage("Address saved and selected.");
    } catch (cause) {
      console.error("Address save failed:", cause);
      setError(cause instanceof Error ? cause.message : "Unable to save address.");
    } finally {
      saveInProgress.current = false;
      setSavingAddress(false);
    }
  }

  const inputClass = "min-h-12 w-full rounded-xl border border-[#E6DCD3] bg-white px-4 py-3 text-sm text-[#2C2320] outline-none transition placeholder:text-[#AA9B92] focus:border-[#D7864E] focus:ring-4 focus:ring-[#ECA96F]/15 disabled:opacity-60";

  return (
    <section aria-labelledby="shipping-heading" className="space-y-6">
      <header className="border-b border-[#EFE8E2] pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B66A3D]">Delivery details</p>
        <h2 id="shipping-heading" className="mt-2 font-serif text-2xl font-semibold text-[#1F1816] sm:text-3xl">Where should we deliver?</h2>
        <p className="mt-2 text-sm leading-6 text-[#6E625C]">Choose a saved address or add a new one for this order.</p>
      </header>

      {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm leading-6 text-red-700">{error}</div>}
      {message && <p role="status" className="rounded-xl bg-[#F0F7ED] p-4 text-sm text-[#416A37]">{message}</p>}

      {loadingAddresses ? (
        <p role="status" className="text-sm text-[#6E625C]">Loading your saved addresses...</p>
      ) : addresses.length === 0 && !showForm ? (
        <button type="button" onClick={() => { setError(""); setLoadingAddresses(true); setLoadAttempt((value) => value + 1); }} className="min-h-11 text-sm font-semibold text-[#A65B30] underline">Retry loading addresses</button>
      ) : (
        <>
          {addresses.length > 0 && <fieldset disabled={savingAddress}>
            <legend className="mb-3 text-sm font-semibold text-[#2C2320]">Saved addresses</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.map((address) => {
                const checked = selected?.id === address.id && !showForm;
                return <label key={address.id} className={`relative flex cursor-pointer gap-3 rounded-2xl border p-4 transition focus-within:ring-4 focus-within:ring-[#ECA96F]/20 ${checked ? "border-[#D7864E] bg-[#FFF9F2] shadow-[0_8px_24px_-20px_rgba(171,93,43,0.65)]" : "border-[#EAE1D9] bg-white hover:border-[#D5BBAA]"}`}>
                  <input type="radio" name="shipping-address" checked={checked} onChange={() => chooseAddress(address)} className="sr-only" />
                  <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${checked ? "border-[#C8753E] bg-[#C8753E] text-white" : "border-[#C8BAB0]"}`}>{checked && <Check className="h-3 w-3" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2"><span className="break-words font-semibold text-[#1F1816]">{address.fullName || "Saved address"}</span>{address.isDefault && <span className="rounded-full bg-[#FFF0C9] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#855B22]">Default</span>}</span>
                    <span className="mt-2 block break-words text-sm leading-6 text-[#6E625C]">{[address.addressLine1, address.addressLine2, address.city, address.state, address.pinCode, address.country].filter(Boolean).join(", ")}</span>
                    <span className="mt-2 block break-words text-sm text-[#6E625C]">{address.phone}</span>
                  </span>
                </label>;
              })}
            </div>
          </fieldset>}

          {selected && !isCompleteAddress(selected) && <p role="alert" className="rounded-xl bg-[#FFF6E8] p-4 text-sm text-[#805321]">This saved address is incomplete. <Link href="/customer/addresses" className="font-semibold underline">Update it in your address book</Link> before checkout, or choose another address.</p>}
          {syncing && <p role="status" className="flex items-center gap-2 text-sm text-[#805C4E]"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> Updating delivery details...</p>}
          {selected && error && isCompleteAddress(selected) && <button type="button" onClick={() => { onChanged(); setError(""); setSyncing(true); setSyncAttempt((value) => value + 1); }} className="min-h-11 text-sm font-semibold text-[#A65B30] underline">Retry delivery details</button>}

          {!showForm && <button type="button" disabled={savingAddress} onClick={openForm} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D5A27F] bg-[#FFF9F4] px-4 text-sm font-semibold text-[#9F592F] hover:bg-[#FFF1E4] disabled:opacity-50"><Plus className="h-4 w-4" aria-hidden="true" /> Add New Address</button>}

          {showForm && <form onSubmit={saveAddress} className="rounded-2xl border border-[#EDE2D9] bg-[#FCF9F5] p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-[#FFF0DA] p-2.5 text-[#B66A3D]"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
              <div><h3 className="font-serif text-xl font-semibold text-[#1F1816]">Add a new address</h3><p className="mt-1 text-sm leading-6 text-[#6E625C]">Save your delivery details to continue securely.</p></div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {addressFields.map((field) => <div key={field.name} className={field.name === "addressLine1" || field.name === "addressLine2" ? "sm:col-span-2" : ""}>
                <label htmlFor={`shipping-${field.name}`} className="mb-1.5 block text-sm font-medium text-[#2C2320]">{field.label}{field.name === "addressLine2" && <span className="ml-1 font-normal text-[#8D7D73]">(optional)</span>}</label>
                <input id={`shipping-${field.name}`} name={field.name} type={field.type || "text"} required={field.name !== "addressLine2"} maxLength={500} disabled={savingAddress} value={form[field.name]} onChange={(event) => { setForm((current) => ({ ...current, [field.name]: event.target.value })); setError(""); }} inputMode={field.name === "phone" || field.name === "pinCode" ? "numeric" : undefined} autoComplete={{ fullName: "name", phone: "tel", email: "email", addressLine1: "address-line1", addressLine2: "address-line2", city: "address-level2", state: "address-level1", pinCode: "postal-code", country: "country-name" }[field.name]} className={inputClass} />
              </div>)}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="submit" disabled={savingAddress} className="min-h-12 flex-1 rounded-xl bg-[#1F1816] px-6 text-sm font-semibold text-white hover:bg-[#3A2C25] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none">{savingAddress ? "Saving address..." : "Save & use this address"}</button>
              {addresses.length > 0 && <button type="button" disabled={savingAddress} onClick={() => chooseAddress(addresses.find((address) => address.isDefault) ?? addresses[0])} className="min-h-12 px-4 text-sm font-semibold text-[#6E625C] disabled:opacity-50">Cancel</button>}
            </div>
          </form>}
        </>
      )}
    </section>
  );
}
