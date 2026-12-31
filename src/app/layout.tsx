import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { MotionProvider } from "@/components/motion-provider";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Noshistan — Good food, made fresh.",
    template: "%s · Noshistan",
  },
  description:
    "Modern Pakistani dining & instant QR table ordering. Slow-simmered karahis, fragrant dum biryanis, and charcoal-grilled kebabs brought hot to your table.",
};

export const viewport: Viewport = {
  themeColor: "#1F1A17",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable}`}
    >
      <body className="min-h-screen bg-cream-grain font-sans text-charcoal antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
