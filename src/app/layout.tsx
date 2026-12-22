import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import { AppProvider } from "@/context/AppContext";
import { Header } from "@/components/Header";
import { SafetyBanner } from "@/components/SafetyBanner";
import { getAllScenes } from "@/lib/scenes";
import { getAllResources } from "@/lib/resources";
import { resourceHref, resourceKindLabel } from "@/lib/resource-meta";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-barlow",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Protocol — Scene Library & Negotiation Templates",
  description:
    "Privacy-first structured scene library, negotiation checklists, partner comparison, and offline Markdown exports.",
  manifest: `${basePath}/manifest.json`,
  appleWebApp: {
    capable: true,
    title: "Protocol",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#070709",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const sceneIndex = [
    ...getAllScenes().map((s) => ({
      id: s.id,
      title: s.title,
      discreet_title: s.discreet_title,
      category: s.category,
      category_slug: s.category_slug,
      intensity: s.intensity,
      kind: "scene" as const,
      href: `/scenes/${s.id}`,
    })),
    ...getAllResources().map((r) => ({
      id: r.id,
      title: r.title,
      discreet_title: r.title,
      category: r.category,
      category_slug: r.category_slug,
      intensity: resourceKindLabel(r.kind),
      kind: r.kind,
      href: resourceHref(r),
    })),
  ];

  return (
    <html lang="en" className={`${barlow.variable} ${inter.variable}`}>
      <head>
        <link rel="manifest" href={`${basePath}/manifest.json`} />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href={`${basePath}/icon.svg`} />
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('${basePath}/sw.js',{scope:'${basePath}/'})})}`,
          }}
        />
      </head>
      <body className="antialiased bg-[#070709] text-[#F5F5F7] flex flex-col min-h-screen">
        <AppProvider>
          <Header scenes={sceneIndex} />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            {children}
          </main>
          <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-24 md:pb-8">
            <SafetyBanner compact />
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
