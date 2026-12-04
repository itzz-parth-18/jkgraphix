import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogOut } from "lucide-react";
import CustomerNavigation from "@/components/customer/CustomerNavigation";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session) redirect("/login?callbackUrl=/customer");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const name = session.user.name?.trim();
  const initials = name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";

  return (
    <div className="min-h-screen bg-[#F9F6F2] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-[#6E625C] hover:text-[#1F1816] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89A84]">
          &larr; Back to store
        </Link>
        <div className="mt-4 grid gap-6 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
          <aside className="min-w-0">
            <div className="rounded-2xl border border-[#EFE8E2] bg-white p-4 sm:p-5">
              <div className="flex min-w-0 items-center gap-3 border-b border-[#EFE8E2] pb-5">
                <div aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5E9E2] text-sm font-semibold text-[#805C4E]">{initials}</div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1F1816]">{name || "My Account"}</p>
                  <p className="truncate text-xs text-[#6E625C]">{session.user.email}</p>
                </div>
              </div>
              <CustomerNavigation />
              <form action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }} className="mt-3 border-t border-[#EFE8E2] pt-3">
                <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#8A5149] transition-colors hover:bg-[#FDF3F1] focus-visible:outline-2 focus-visible:outline-[#C89A84] motion-reduce:transition-none">
                  <LogOut size={18} aria-hidden="true" /> Logout
                </button>
              </form>
            </div>
          </aside>
          <main className="min-w-0 pb-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
