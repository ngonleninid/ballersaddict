import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Anton, Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { LoadingScreen } from "@/components/site/loading-screen";
import { OfflineOverlay } from "@/components/site/offline-overlay";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Ballers Addict — Hooked on hoops",
  description:
    "Ballers Addict makes loud, graffiti-print basketball shorts for people who can't stop playing. Drop 01 lands in five colourways.",
  openGraph: {
    title: "Ballers Addict — Hooked on hoops",
    description: "Loud, graffiti-print basketball shorts. Drop 01, five colourways.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf8f1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} ${anton.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="gtm-datalayer" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <Script src="https://www.googletagmanager.com/gtm.js?id=GTM-59MF8KFP" strategy="afterInteractive" />
        <LoadingScreen />
        {children}
        <OfflineOverlay />
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
