"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { TourFaq } from "@/types";

export function FaqAccordion({ faqs }: { faqs: TourFaq[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {faqs.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={idx}
            className="overflow-hidden rounded-2xl border border-stone-border bg-white"
          >
            <button
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-forest-dark"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-ember transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-stone-border/60 px-5 py-4 text-[15px] leading-relaxed text-bark/85">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
