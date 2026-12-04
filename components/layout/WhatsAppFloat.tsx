import { MessageCircle } from "lucide-react";
import { getStoreSettings } from "@/lib/store-settings-server";

export default async function WhatsAppFloat() {
  const { STORE_NAME, WHATSAPP_NUMBER } = await getStoreSettings();
  const message = `Hi ${STORE_NAME}, I need some help with my custom gift!`;

  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-14 h-14 bg-[#25D366] text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300 hover:bg-[#1ebd5a]"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle className="w-8 h-8" />
    </a>
  );
}