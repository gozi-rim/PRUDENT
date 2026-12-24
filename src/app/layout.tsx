import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prudent Monitoring | Transaction Monitoring & Portfolio Intelligence",
  description:
    "Independent transaction monitoring, verification, and portfolio oversight platform for institutional capital providers and investees.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} scroll-smooth`}>
      <body className="min-h-screen bg-[#F7F9FB] font-sans text-[#1E293B] antialiased">
        {children}
      </body>
    </html>
  );
}
