"use client";

import { useCallback, useEffect, useState } from "react";
import { addressFields, emptyAddress, type AddressValues, type SavedAddress } from "./address-types";

export default function AddressBook() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<AddressValues>(emptyAddress);

  const load = useCallback(async () => {
    const response = await fetch("/api/customer/addresses", { cache: "no-store" });
    const data: { addresses?: SavedAddress[]; error?: string } = await response.json();
    if (!response.ok || !data.addresses) throw new Error(data.error || "Unable to load addresses.");
    setAddresses(data.addresses);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/addresses", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data: { addresses?: SavedAddress[]; error?: string } = await response.json();
        if (!response.ok || !data.addresses) throw new Error(data.error || "Unable to load addresses.");
        if (!controller.signal.aborted) setAddresses(data.addresses);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          console.error("Address loading failed:", cause);
          setError(cause instanceof Error ? cause.message : "Unable to load addresses.");
        }
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function mutate(url: string, method: string, body?: AddressValues) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(url, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update address.");
      await load();
      setShowForm(false);
      setEditing(null);
      setMessage(method === "DELETE" ? "Address removed." : method === "PATCH" ? "Default address updated." : "Address saved.");
    } catch (cause) {
      console.error("Address update failed:", cause);
      setError(cause instanceof Error ? cause.message : "Unable to update address.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p><h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1816]">Saved Addresses</h1><p className="mt-2 text-sm text-[#6E625C]">Manage your delivery details for future orders.</p></div>
        <button type="button" onClick={() => { setEditing(null); setForm(emptyAddress); setShowForm(true); }} className="min-h-11 rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white hover:bg-[#322724]">Add address</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-700">{message}</p>}
      {showForm && <form onSubmit={(event) => { event.preventDefault(); void mutate(editing ? `/api/customer/addresses/${editing}` : "/api/customer/addresses", editing ? "PUT" : "POST", form); }} className="mt-6 rounded-2xl border border-[#EFE8E2] bg-white p-5 sm:p-7">
        <h2 className="font-serif text-xl font-semibold">{editing ? "Edit address" : "New address"}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">{addressFields.map((field) => <div key={field.name}>
          <label htmlFor={`address-${field.name}`} className="mb-1 block text-sm font-medium">{field.label}</label>
          <input id={`address-${field.name}`} type={field.type || "text"} value={form[field.name]} required={field.name !== "addressLine2"} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} className="min-h-11 w-full rounded-xl border border-[#E5DDD6] px-3 outline-none focus:border-[#C89A84]" />
        </div>)}</div>
        <div className="mt-5 flex gap-3"><button disabled={busy} className="min-h-11 rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save address"}</button><button type="button" onClick={() => setShowForm(false)} className="min-h-11 px-3 text-sm text-[#6E625C]">Cancel</button></div>
      </form>}
      {loading ? <p className="mt-6 text-sm text-[#6E625C]">Loading addresses...</p> : addresses.length === 0 ? (!error && <div className="mt-6 rounded-2xl border border-[#EFE8E2] bg-white p-6 text-sm text-[#6E625C]">No saved addresses yet.</div>) :
        <div className="mt-6 grid gap-4 lg:grid-cols-2">{addresses.map((address) => <article key={address.id} className="min-w-0 rounded-2xl border border-[#EFE8E2] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-[#1F1816]">{address.fullName || "Address from an order"}</h2>{address.isDefault && <span className="rounded-full bg-[#F5E9E2] px-3 py-1 text-xs font-semibold text-[#704B3E]">Default</span>}</div>
          <p className="mt-3 break-words text-sm leading-6 text-[#6E625C]">{[address.addressLine1, address.addressLine2, address.city, address.state, address.pinCode, address.country].filter(Boolean).join(", ")}</p>
          <p className="mt-2 break-all text-sm text-[#6E625C]">{address.phone}{address.phone && address.email ? " · " : ""}{address.email}</p>
          {(!address.phone || !address.email || !address.city || !address.state || !address.pinCode || !address.country) && <p className="mt-2 text-xs text-[#8A5149]">Review and complete this address before checkout.</p>}
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-[#805C4E]">
            <button type="button" disabled={busy} onClick={() => { setEditing(address.id); setForm(address); setShowForm(true); }} className="min-h-11">Edit</button>
            {!address.isDefault && <button type="button" disabled={busy} onClick={() => void mutate(`/api/customer/addresses/${address.id}`, "PATCH")} className="min-h-11">Set default</button>}
            <button type="button" disabled={busy} onClick={() => { if (window.confirm("Remove this saved address? Past orders will not change.")) void mutate(`/api/customer/addresses/${address.id}`, "DELETE"); }} className="min-h-11 text-[#9A5148]">Remove</button>
          </div>
        </article>)}</div>}
      <p className="mt-5 text-xs text-[#8C7A72]">Changing or removing an address does not change past orders. Removing your default leaves no default selected.</p>
    </div>
  );
}
