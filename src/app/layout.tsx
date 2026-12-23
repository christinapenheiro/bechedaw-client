import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { WishlistProvider } from "@/components/wishlist/WishlistProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Bechedaw.com — Buy & Sell Pre-Owned Goods",
    template: "%s | Bechedaw.com",
  },
  description:
    "Bechedaw.com is a community marketplace for buying and selling pre-owned goods across Bangladesh. Discover great items from approved sellers and pay securely in BDT.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <WishlistProvider>{children}</WishlistProvider>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
