import type { Metadata } from "next";
import { Google_Sans_Flex } from "next/font/google";
import { RouteProvider } from "@/providers/route-provider";
import "./globals.css";

// Averra's type family (Figma: Typography/Application/*). Untitled UI's theme reads it via --font-body.
const googleSansFlex = Google_Sans_Flex({
  variable: "--font-google-sans-flex",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  // Until the font loads (or if it can't), use the device's own UI font. Next can't size-match a
  // fallback for this family (it has no metrics for it), so that adjustment is off.
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Averra",
  description: "Averra",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${googleSansFlex.variable} h-full antialiased`}>
      <body className="min-h-full">
        <RouteProvider>{children}</RouteProvider>
      </body>
    </html>
  );
}
