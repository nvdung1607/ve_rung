"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, CloudSun, Compass, Menu, ShoppingBag, Trees, X } from "lucide-react";
import type { SiteSettings } from "@/types";

export function Navbar({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navItems = [
    { href: "/#tours", label: "Tours trekking", icon: Compass },
    { href: "/#stories", label: "Nhật ký & Feedback", icon: BookOpen },
    { href: "/thoi-tiet", label: "Thời tiết trekking", icon: CloudSun },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-stone-border/70 bg-stone-bg/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-dark text-stone-bg transition-transform group-hover:scale-105">
            <Trees className="h-5 w-5 text-ember" />
          </div>
          <div className="leading-tight">
            <span className="font-serif text-xl font-bold tracking-tight text-forest-dark">
              {settings.brandName}
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-sage">
              {settings.brandEnglish}
            </span>
          </div>
        </Link>

        {/* Desktop Nav matching GLT: Tours trekking | Nhật ký | Thời tiết trekking | Cửa hàng (pill CTA) */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-forest-dark text-stone-bg"
                    : "text-bark/80 hover:bg-moss/10 hover:text-forest-dark"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/products"
            className={`ml-1 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold shadow-sm transition-colors ${
              pathname.startsWith("/products")
                ? "bg-forest-dark text-white"
                : "bg-ember text-white hover:bg-ember-dark"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Cửa hàng
          </Link>
        </nav>

        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-xl border border-stone-border p-2 text-forest-dark md:hidden"
          aria-label="Mở menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-stone-border bg-stone-bg px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-forest-dark hover:bg-moss/10"
              >
                <item.icon className="h-4 w-4 text-ember" />
                {item.label}
              </Link>
            ))}
            <Link
              href="/products"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl bg-ember px-3 py-2.5 text-sm font-semibold text-white"
            >
              <ShoppingBag className="h-4 w-4" />
              Cửa hàng đồ trekking
            </Link>
            <Link
              href="/danh-gia"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-forest-dark hover:bg-moss/10"
            >
              Gửi cảm nhận sau tour
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
