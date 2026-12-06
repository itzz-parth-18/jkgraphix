"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { LayoutDashboard, ShoppingBag, Package, Settings, LogOut, Sparkles, Tags, Users, MessageSquare, Briefcase, Star, Menu, X } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "loading") return;
    if (pathname === "/admin/login") return;

    if (!session || session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [session, status, pathname, router]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (status === "loading" || (!session && pathname !== "/admin/login")) {
    return <div className="flex h-screen items-center justify-center bg-cream-dark text-espresso">Loading...</div>;
  }

  return (
    <div className="flex h-dvh flex-col bg-cream-dark lg:flex-row">
      <div className="flex shrink-0 items-center justify-between bg-espresso px-4 py-3 text-cream lg:hidden">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-rose" />
          <span className="font-serif text-lg font-bold">Workshop Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="admin-navigation"
          aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
          className="rounded-lg p-2 hover:bg-white/10"
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {/* Sidebar */}
      <div id="admin-navigation" className={`${menuOpen ? "flex" : "hidden"} max-h-[50dvh] shrink-0 flex-col overflow-y-auto bg-espresso text-cream lg:flex lg:max-h-none lg:w-64`}>
        <div className="hidden p-6 items-center gap-2 border-b border-white/10 lg:flex">
          <Sparkles className="w-5 h-5 text-rose" />
          <span className="font-serif font-bold text-lg">Workshop Admin</span>
        </div>
        
        <nav
          className="flex-1 px-4 py-4 space-y-2 lg:overflow-y-auto lg:py-6"
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a")) setMenuOpen(false);
          }}
        >
          <Link href="/admin/dashboard" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/dashboard" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <LayoutDashboard className="w-5 h-5" /> Dashboard
          </Link>
          <Link href="/admin/orders" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/orders" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <ShoppingBag className="w-5 h-5" /> Orders
          </Link>
          <Link href="/admin/products" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/products" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <Package className="w-5 h-5" /> Products
          </Link>
          
          <Link href="/admin/categories" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/categories" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <Tags className="w-5 h-5" /> Categories
          </Link>
          <Link href="/admin/customers" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/customers" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <Users className="w-5 h-5" /> Customers
          </Link>
          <Link href="/admin/reviews" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/reviews" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <Star className="w-5 h-5" /> Reviews
          </Link>

          {/* INQUIRIES LINK FIXED */}
          <Link href="/admin/inquiries" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/inquiries" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <MessageSquare className="w-5 h-5" /> Inquiries
          </Link>

          <Link href="/admin/portfolio" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/portfolio" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
  <Briefcase className="w-5 h-5" /> Portfolio
</Link>

          <Link href="/admin/settings" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${pathname === "/admin/settings" ? "bg-rose text-white" : "hover:bg-white/10"}`}>
            <Settings className="w-5 h-5" /> Settings
          </Link>
        </nav>

        <div className="p-4 border-t border-white/10">
          <button 
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 text-taupe transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="m-2 min-h-0 min-w-0 flex-1 overflow-auto rounded-2xl border border-taupe-border bg-white shadow-sm after:block after:h-20 lg:after:hidden">
        {children}
      </div>
    </div>
  );
}