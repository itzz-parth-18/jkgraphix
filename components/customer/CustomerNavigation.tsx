"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, ShoppingBag, UserRound, Settings, MapPin, Heart, Star } from "lucide-react";

const links = [
  { href: "/customer", label: "Overview", icon: LayoutGrid },
  { href: "/customer/orders", label: "My Orders", icon: ShoppingBag },
  { href: "/customer/profile", label: "My Profile", icon: UserRound },
  { href: "/customer/addresses", label: "Addresses", icon: MapPin },
  { href: "/customer/wishlist", label: "Wishlist", icon: Heart },
  { href: "/customer/reviews", label: "My Reviews", icon: Star },
  { href: "/customer/settings", label: "Settings", icon: Settings },
];

export default function CustomerNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account navigation" className="mt-3 grid grid-cols-2 gap-1 md:grid-cols-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== "/customer" && pathname.startsWith(`${href}/`));
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C89A84] motion-reduce:transition-none ${active ? "bg-[#F5E9E2] text-[#704B3E]" : "text-[#6E625C] hover:bg-[#F9F6F2] hover:text-[#1F1816]"}`}>
            <Icon size={18} className="shrink-0" aria-hidden="true" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
