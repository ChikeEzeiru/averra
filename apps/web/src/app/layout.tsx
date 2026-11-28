import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Untitled UI's theme reads --font-inter for body and display text
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Averra",
  description: "Averra",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
