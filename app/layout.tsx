import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "@/app/api/uploadthing/core";
import Footer from "@/components/Footer";
import AuthSessionProvider from "@/components/providers/SessionProvider";
import Script from "next/script";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import NavigationProgress from "@/components/layout/NavigationProgress";
import CartUIProvider from "@/components/cart/CartUIProvider";
import { WishlistProvider } from "@/components/customer/WishlistProvider";
import { StoreSettingsProvider } from "@/components/providers/StoreSettingsProvider";
import { getStoreSettings } from "@/lib/store-settings-server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { STORE_NAME } = await getStoreSettings();
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "https://jkgraphix.com"
    ),
    title: {
      default: `${STORE_NAME} — Custom Printing & Design Solutions`,
      template: `%s | ${STORE_NAME}`,
    },
    description:
      `Professional custom printing, business branding, and design solutions by ${STORE_NAME}.`,
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: "/",
      siteName: STORE_NAME,
      title: `${STORE_NAME} — Custom Printing & Design Solutions`,
      description: "Professional custom printing, business branding, and design solutions.",
    },
    twitter: {
      card: "summary_large_image",
      title: `${STORE_NAME} — Custom Printing & Design Solutions`,
      description: "Professional custom printing, business branding, and design solutions.",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getStoreSettings();
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col justify-between">
        <NavigationProgress />

        <StoreSettingsProvider settings={settings}>
          <AuthSessionProvider>
            <WishlistProvider>
              <CartUIProvider>
                <div className="flex-grow">{children}</div>

                <Footer />

                <NextSSRPlugin
                  routerConfig={extractRouterConfig(ourFileRouter)}
                />
              </CartUIProvider>
            </WishlistProvider>
          </AuthSessionProvider>

          {/* Global Floating WhatsApp Button */}
          <WhatsAppFloat />
        </StoreSettingsProvider>

        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
