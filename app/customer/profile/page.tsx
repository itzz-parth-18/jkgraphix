import { updateProfile } from "./actions";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import ProfileSaveButton from "@/components/customer/ProfileSaveButton";

export default async function CustomerProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user) redirect("/login");

  const inputClass = "w-full rounded-xl border border-[#E5DDD6] bg-white px-4 py-3 text-[#1F1816] outline-none focus:border-[#C89A84] focus:ring-2 focus:ring-[#F5E9E2]";

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1816]">My Profile</h1>
      <p className="mt-2 text-sm text-[#6E625C]">Manage your personal information.</p>
      <form action={updateProfile} className="mt-7 rounded-2xl border border-[#EFE8E2] bg-white p-5 sm:p-8">
        <h2 className="font-serif text-xl font-semibold text-[#1F1816]">Personal details</h2>
        <p className="mt-1 text-sm text-[#6E625C]">Update the details associated with your account.</p>
        <div className="mt-7 max-w-2xl space-y-6">
          <div>
            <label htmlFor="profile-name" className="mb-2 block text-sm font-medium text-[#1F1816]">Full Name</label>
            <input id="profile-name" name="name" defaultValue={user.name ?? ""} autoComplete="name" className={inputClass} />
          </div>
          <div>
            <label htmlFor="profile-email" className="mb-2 block text-sm font-medium text-[#1F1816]">Email</label>
            <input id="profile-email" value={user.email} readOnly className="w-full rounded-xl border border-[#E5DDD6] bg-[#F9F6F2] px-4 py-3 text-[#6E625C]" />
            <p className="mt-2 text-xs text-[#8C7A72]">Your account email cannot be changed here.</p>
          </div>
          <div>
            <label htmlFor="profile-phone" className="mb-2 block text-sm font-medium text-[#1F1816]">Phone Number</label>
            <input id="profile-phone" name="phone" defaultValue={user.phone ?? ""} placeholder="Enter your phone number" autoComplete="tel" className={inputClass} />
          </div>
          <ProfileSaveButton />
        </div>
      </form>
    </div>
  );
}
