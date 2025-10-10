import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/header/site-header";
import { fetchCategories } from "@/lib/prestashop";
import CartAddModal from "@/components/cart/cart-add-modal";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PrestaShop Storefront",
  description: "Headless PrestaShop storefront powered by Next.js",
};

async function loadCategories() {
  try {
    return await fetchCategories();
  } catch (error) {
    console.error("Failed to load categories from PrestaShop", error);
    return [];
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const categories = await loadCategories();

  return (
    <html lang="en" className="bg-zinc-50">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-zinc-50 text-zinc-900 antialiased`}>
        <SiteHeader categories={categories} />
        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-4 pb-16 pt-10 sm:px-6">
          {children}
        </main>
        <CartAddModal />
      </body>
    </html>
  );
}
