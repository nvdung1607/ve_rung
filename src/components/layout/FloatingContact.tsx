"use client";

import { useState } from "react";
import { MessageCircle, Phone, X } from "lucide-react";
import type { SiteSettings } from "@/types";

export function FloatingContact({ settings }: { settings: SiteSettings }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-24 right-4 z-40 flex flex-col items-end gap-2.5 lg:bottom-6 lg:right-6">
      {expanded && (
        <div className="flex flex-col items-end gap-2">
          <a
            href={`https://zalo.me/${settings.contact.zalo}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-full bg-[#0068FF] px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105"
          >
            <MessageCircle className="h-4 w-4" />
            Chat Zalo {settings.contact.phone}
          </a>
          <a
            href={`tel:${settings.contact.zalo}`}
            className="flex items-center gap-2 rounded-full bg-moss px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105"
          >
            <Phone className="h-4 w-4" />
            Gọi ngay {settings.contact.phone}
          </a>
        </div>
      )}

      <button
        onClick={() => setExpanded((v) => !v)}
        aria-label="Liên hệ nhanh"
        className="flex h-13 w-13 items-center justify-center rounded-full bg-ember text-white shadow-xl transition-transform hover:scale-105 hover:bg-ember-dark"
      >
        {expanded ? <X className="h-5 w-5" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
