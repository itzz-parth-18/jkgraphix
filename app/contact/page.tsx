import type { Metadata } from "next";
import ContactClient from "@/components/contact/ContactClient";
import { getStoreSettings } from "@/lib/store-settings-server";

export async function generateMetadata(): Promise<Metadata> {
  const { STORE_NAME } = await getStoreSettings();
  const description = `Get in touch with ${STORE_NAME} for custom printing, personalized keepsakes, and business design inquiries.`;
  return {
    title: "Contact Us",
    description,
    openGraph: { title: `Contact Us | ${STORE_NAME}`, description, url: "/contact" },
  };
}

export default async function ContactPage() {
  const { SUPPORT_EMAIL, WHATSAPP_NUMBER } = await getStoreSettings();
  return <ContactClient supportEmail={SUPPORT_EMAIL} whatsappNumber={WHATSAPP_NUMBER} />;
}
