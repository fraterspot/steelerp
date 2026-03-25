import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Construction ERP",
  description: "Mini ERP for construction",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AppProvider>
          <div className="min-h-screen bg-gray-50">
            <nav className="bg-white border-b border-gray-200 px-4 py-2">
              <div className="flex items-center gap-6">
                <Link href="/dashboard" className="text-lg font-semibold text-gray-800">
                  Construction ERP
                </Link>
                <div className="flex gap-4 text-sm">
                  <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">Dashboard</Link>
                  <Link href="/procurement" className="text-gray-600 hover:text-gray-900">Procurement</Link>
                  <Link href="/inventory" className="text-gray-600 hover:text-gray-900">Inventory</Link>
                  <Link href="/costs" className="text-gray-600 hover:text-gray-900">Costs</Link>
                  <Link href="/master" className="text-gray-600 hover:text-gray-900">Master</Link>
                </div>
              </div>
            </nav>
            <main className="p-4">
              {children}
            </main>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}