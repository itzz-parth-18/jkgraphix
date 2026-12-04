
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import CheckoutClient from "@/components/checkout/CheckoutClient";
import { getCart } from "@/lib/cart";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Secure Checkout",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutPage() {

const session = await auth();

if (!session) {
  redirect("/login");
}

const cart = await getCart();

if (cart?.items.some((item) => item.variantIssue)) {
  return (
    <main className="mx-auto min-h-[50vh] max-w-4xl px-6 py-16">
      <h1 className="font-serif text-3xl font-bold text-[#1F1816]">Review your cart</h1>
      <p role="alert" className="mt-4 text-sm text-red-700">A selected size is no longer available. Remove the unavailable item before checkout.</p>
      <Link href="/cart" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white">Return to cart</Link>
    </main>
  );
}

const serializedCart = JSON.parse(
  JSON.stringify(cart)
);

  return (
    <div className="min-h-screen bg-[#F9F6F2] text-[#2C2320] flex flex-col">
      
      <main className="flex-grow max-w-4xl mx-auto px-6 py-16">
        <h1 className="font-serif text-3xl font-bold text-[#1F1816] mb-6">Secure Checkout</h1>
       <CheckoutClient
  cart={serializedCart}
/>
      </main>
    </div>
  );
}