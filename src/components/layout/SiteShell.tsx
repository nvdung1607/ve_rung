"use client";

import { usePathname } from "next/navigation";
import type { SiteSettings } from "@/types";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { FloatingContact } from "./FloatingContact";

export function SiteShell({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isPortal =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/leader") ||
    pathname.startsWith("/sale") ||
    pathname.startsWith("/login");

  if (isPortal) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar settings={settings} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
      <FloatingContact settings={settings} />
    </div>
  );
}
