import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Lora } from "next/font/google";
import "./globals.css";
import { getSiteSettings } from "@/lib/data-store";
import { SiteShell } from "@/components/layout/SiteShell";

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  variable: "--font-lora",
  weight: ["400", "500", "600", "700"],
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  variable: "--font-be-vietnam",
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: `${settings.brandName} / ${settings.brandEnglish} — Trekking Tây Bắc Nguyên Bản`,
    description: settings.slogan,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

  return (
    <html lang="vi" className={`${lora.variable} ${beVietnam.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen antialiased bg-stone-bg text-bark selection:bg-ember/20 selection:text-forest-dark">
        <SiteShell settings={settings}>{children}</SiteShell>
      </body>
    </html>
  );
}
