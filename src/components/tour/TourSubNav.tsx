"use client";

import { useEffect, useState } from "react";
import { formatVnd } from "@/lib/utils";

interface NavItem {
  id: string;
  label: string;
}

export function TourSubNav({
  items,
  priceVnd,
}: {
  items: NavItem[];
  priceVnd: number;
}) {
  const [activeId, setActiveId] = useState(items[0]?.id || "overview");

  useEffect(() => {
    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-120px 0px -55% 0px",
        threshold: 0.05,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  return (
    <div className="sticky top-16 z-30 border-b border-stone-border bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1.5 text-sm font-medium">
          {items.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 transition-colors ${
                  active
                    ? "bg-forest-dark font-semibold text-white"
                    : "text-bark/85 hover:bg-stone-bg hover:text-forest-dark"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </div>
        <div className="hidden shrink-0 items-center gap-3 sm:flex">
          <span className="font-mono text-base font-bold text-forest-dark">
            {formatVnd(priceVnd)}
          </span>
          <a
            href="#booking"
            className="rounded-full bg-ember px-4 py-2 text-sm font-semibold text-white hover:bg-ember-dark"
          >
            Đăng ký
          </a>
        </div>
      </div>
    </div>
  );
}
