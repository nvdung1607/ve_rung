"use client";

import { MessageCircle } from "lucide-react";
import { formatVnd } from "@/lib/utils";

export function MobileStickyBar({
  priceVnd,
  zaloPhone,
}: {
  priceVnd: number;
  zaloPhone: string;
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-stone-border bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-sage">
            Trọn gói
          </p>
          <p className="font-mono text-base font-bold text-forest-dark">
            {formatVnd(priceVnd)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`https://zalo.me/${zaloPhone}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0068FF]/30 bg-[#0068FF]/10 px-3.5 py-2.5 text-xs font-semibold text-[#0068FF]"
          >
            <MessageCircle className="h-4 w-4" />
            Zalo
          </a>
          <a
            href="#booking"
            className="rounded-full bg-ember px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-ember-dark"
          >
            Đăng ký giữ chỗ
          </a>
        </div>
      </div>
    </div>
  );
}
