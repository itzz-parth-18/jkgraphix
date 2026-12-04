import { auth } from "@/lib/auth";
import { getStoreSettings } from "@/lib/store-settings-server";
import { redirect } from "next/navigation";
import StoreSettingsForm from "./StoreSettingsForm";

export default async function AdminSettingsPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/");

  const settings = await getStoreSettings();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-semibold text-espresso">Store Settings</h1>
        <p className="text-sm text-taupe mt-1">Manage your store identity, support and social links across the website.</p>
      </div>
      <StoreSettingsForm initialSettings={settings} />
    </div>
  );
}
