import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function CustomerSettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user) redirect("/login");

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1816]">Settings</h1>
      <p className="mt-2 text-sm text-[#6E625C]">Review your account information and session.</p>
      <section className="mt-7 rounded-2xl border border-[#EFE8E2] bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1F1816]">Account information</h2>
            <p className="mt-1 text-sm text-[#6E625C]">The details associated with your account.</p>
          </div>
          <Link href="/customer/profile" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#805C4E] hover:text-[#1F1816]">Edit profile &rarr;</Link>
        </div>
        <dl className="mt-5 divide-y divide-[#EFE8E2] text-sm">
          {[{ label: "Name", value: user.name || "Not provided" }, { label: "Email", value: user.email }, { label: "Phone", value: user.phone || "Not provided" }].map(({ label, value }) => (
            <div key={label} className="grid gap-1 py-4 sm:grid-cols-[140px_minmax(0,1fr)]">
              <dt className="text-[#6E625C]">{label}</dt>
              <dd className="break-all font-medium text-[#1F1816]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-4 rounded-2xl border border-[#EFE8E2] bg-white p-5 sm:p-8">
        <h2 className="font-serif text-xl font-semibold text-[#1F1816]">Session</h2>
        <p className="mt-1 text-sm text-[#6E625C]">Sign out of your account on this device.</p>
        <form action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}>
          <button type="submit" className="mt-5 min-h-11 rounded-xl border border-[#E9CCC7] px-5 text-sm font-semibold text-[#9A5148] transition-colors hover:bg-[#FDF3F1] focus-visible:outline-2 focus-visible:outline-[#C89A84] motion-reduce:transition-none">Logout</button>
        </form>
      </section>
    </div>
  );
}
