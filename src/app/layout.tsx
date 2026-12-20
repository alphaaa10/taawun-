import type { Metadata, Viewport } from "next";
import {
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/shared/AppProviders";
import { AppShell } from "@/components/shared/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

const notoArabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-arabic",
  display: "swap",
});

const notoUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-urdu",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Taawun — Community, Charity & Prayer",
  description:
    "A calm, trustworthy community app for Muslims in India: local business directory, Sadqa & charity, prayer times, Qibla, and nearby masjids.",
  icons: {
    icon: "/icons/taawun-dome.svg",
    apple: "/icons/taawun-dome.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#2B3A67",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${plusJakarta.variable} ${notoDevanagari.variable} ${notoArabic.variable} ${notoUrdu.variable}`}
    >
      <body className="antialiased">
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
