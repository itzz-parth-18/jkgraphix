"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { UploadButton } from "@uploadthing/react";
import { MessageSquare, Save, Share2, Store } from "lucide-react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { DEFAULT_STORE_SETTINGS, type StoreSettingKey, type StoreSettings } from "@/lib/store-settings";

const inputClass = "w-full px-3 py-2 border border-taupe-border rounded-lg focus:outline-none focus:border-rose text-sm bg-cream";

export default function StoreSettingsForm({ initialSettings }: { initialSettings: StoreSettings }) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const savingRef = useRef(false);
  const router = useRouter();

  function update(key: StoreSettingKey, value: string) {
    setSettings((current) => ({ ...current, [key]: value }));
    setMessage("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || uploading) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to save settings.");
      setMessage("Settings saved successfully.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <fieldset disabled={saving} className="min-w-0 space-y-6">
        <section className="bg-white border border-taupe-border rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2 border-b border-taupe-border/50 pb-4">
            <Store className="w-5 h-5 text-rose" />
            <h2 className="text-lg font-serif font-semibold text-espresso">Store Identity</h2>
          </div>
          <div>
            <label htmlFor="store-name" className="block text-sm font-medium text-espresso mb-1">Store Name</label>
            <input id="store-name" required maxLength={100} value={settings.STORE_NAME} onChange={(e) => update("STORE_NAME", e.target.value)} className={inputClass} />
          </div>
          <div>
            <p className="block text-sm font-medium text-espresso mb-2">Store Logo</p>
            <div className="flex flex-wrap items-center gap-4">
              <Image src={settings.LOGO_URL} alt="Current store logo" width={80} height={80} className="h-20 w-20 rounded-xl border border-taupe-border object-contain bg-cream" />
              <div className="space-y-2">
                <UploadButton<OurFileRouter, "storeLogoUploader">
                  endpoint="storeLogoUploader"
                  disabled={saving || uploading}
                  onUploadBegin={() => { setUploading(true); setError(""); setMessage(""); }}
                  onClientUploadComplete={(files) => {
                    setUploading(false);
                    if (!files[0]?.ufsUrl) {
                      setError("Logo upload did not return a URL. Please try again.");
                      return;
                    }
                    update("LOGO_URL", files[0].ufsUrl);
                  }}
                  onUploadError={(uploadError) => { setUploading(false); setError(`Logo upload failed: ${uploadError.message}`); }}
                />
                <p className="text-xs text-taupe">One JPG, PNG, or WebP image up to 4 MB. Save settings to publish it.</p>
                <button type="button" onClick={() => update("LOGO_URL", DEFAULT_STORE_SETTINGS.LOGO_URL)} disabled={uploading} className="text-xs font-semibold text-rose underline">Use original logo</button>
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="support-email" className="block text-sm font-medium text-espresso mb-1">Support Email</label>
            <input id="support-email" type="email" required maxLength={254} value={settings.SUPPORT_EMAIL} onChange={(e) => update("SUPPORT_EMAIL", e.target.value)} className={inputClass} />
          </div>
        </section>

        <section className="bg-white border border-taupe-border rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2 border-b border-taupe-border/50 pb-4">
            <Share2 className="w-5 h-5 text-rose" />
            <h2 className="text-lg font-serif font-semibold text-espresso">Social Links</h2>
          </div>
          <div>
            <label htmlFor="instagram-url" className="block text-sm font-medium text-espresso mb-1">Instagram URL</label>
            <input id="instagram-url" type="url" required maxLength={2048} value={settings.INSTAGRAM_URL} onChange={(e) => update("INSTAGRAM_URL", e.target.value)} placeholder="https://instagram.com/yourprofile" className={inputClass} />
          </div>
          <div>
            <label htmlFor="whatsapp-number" className="flex items-center gap-2 text-sm font-medium text-espresso mb-1"><MessageSquare className="w-4 h-4 text-emerald-600" /> WhatsApp Number</label>
            <input id="whatsapp-number" type="tel" required value={settings.WHATSAPP_NUMBER} onChange={(e) => update("WHATSAPP_NUMBER", e.target.value)} placeholder="919876543210" className={inputClass} />
            <p className="text-xs text-taupe mt-1">Include the country code, for example 91 for India.</p>
          </div>
        </section>

        <section className="bg-white border border-taupe-border rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2 border-b border-taupe-border/50 pb-4">
            <Store className="w-5 h-5 text-rose" />
            <h2 className="text-lg font-serif font-semibold text-espresso">Completed Orders Display</h2>
          </div>
          <div>
            <label htmlFor="completed-orders-count" className="block text-sm font-medium text-espresso mb-1">Completed Orders</label>
            <input id="completed-orders-count" type="text" inputMode="numeric" pattern="[0-9]{1,9}" maxLength={9} required value={settings.COMPLETED_ORDERS_COUNT} onChange={(e) => update("COMPLETED_ORDERS_COUNT", e.target.value)} className={inputClass} />
            <p className="text-xs text-taupe mt-1">Enter the number only; + is added automatically. This display is set manually, not calculated from orders.</p>
          </div>
        </section>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={saving || uploading} className="flex items-center gap-2 bg-espresso text-cream px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-espresso-hover transition shadow-sm disabled:opacity-50">
          <Save className="w-4 h-4" /> {saving ? "Saving..." : uploading ? "Uploading logo..." : "Save Settings"}
        </button>
      </div>
    </form>
  );
}
