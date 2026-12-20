"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, CloudSun, Quote, Star, Users } from "lucide-react";
import type { CustomerFeedback, TripStory } from "@/types";

export function StoriesAndFeedbackTabs({
  stories,
  feedbacks,
}: {
  stories: TripStory[];
  feedbacks: CustomerFeedback[];
}) {
  const [tab, setTab] = useState<"stories" | "feedbacks">("stories");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-full border border-stone-border bg-white p-1">
          <button
            onClick={() => setTab("stories")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              tab === "stories"
                ? "bg-forest-dark text-white"
                : "text-bark/75 hover:text-forest-dark"
            }`}
          >
            Nhật ký các tour đã qua ({stories.length})
          </button>
          <button
            onClick={() => setTab("feedbacks")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              tab === "feedbacks"
                ? "bg-ember text-white"
                : "text-bark/75 hover:text-forest-dark"
            }`}
          >
            Feedback khách hàng ({feedbacks.length})
          </button>
        </div>

        <Link
          href="/danh-gia"
          className="rounded-full border border-moss bg-moss/10 px-5 py-2 text-sm font-semibold text-forest-dark hover:bg-moss hover:text-white"
        >
          + Gửi cảm nhận của bạn
        </Link>
      </div>

      {tab === "stories" ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
            <Link
              key={story.id}
              href={`/nhat-ky/${story.slug}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-stone-border bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={story.coverImage}
                  alt={story.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-dark/80 px-3 py-1 font-mono text-xs text-white backdrop-blur-sm">
                  {story.tourName}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-sage">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-ember" />
                      {story.tripDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-moss" />
                      {story.guestCount} khách
                    </span>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-moss">
                    <CloudSun className="h-4 w-4 text-ember" />
                    {story.weatherSummary}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-bold text-forest-dark group-hover:text-moss">
                    {story.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-bark/80">{story.summary}</p>
                </div>
                <span className="mt-4 inline-block text-sm font-semibold text-ember">
                  Đọc nhật ký & xem {story.gallery.length} ảnh →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              className="break-inside-avoid rounded-3xl border border-stone-border bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex gap-0.5 text-ember">
                  {Array.from({ length: fb.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-ember" />
                  ))}
                </div>
                <Quote className="h-5 w-5 text-stone-border" />
              </div>

              <p className="mt-4 text-[15px] leading-relaxed text-bark/90">
                &ldquo;{fb.quote}&rdquo;
              </p>

              {fb.photos && fb.photos.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {fb.photos.map((photo, idx) => (
                    <img
                      key={idx}
                      src={photo}
                      alt={`Ảnh từ ${fb.authorName}`}
                      className="h-28 w-full rounded-xl object-cover"
                    />
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-stone-border/60 pt-3 text-xs">
                <div>
                  <p className="font-semibold text-forest-dark">{fb.authorName}</p>
                  <Link
                    href={fb.tourSlug ? `/tours/${fb.tourSlug}` : "/#tours"}
                    className="text-sage hover:text-ember"
                  >
                    {fb.tourName} · {fb.tripDate}
                  </Link>
                </div>
                <span className="rounded-full bg-stone-bg px-2.5 py-0.5 font-mono text-[10px] uppercase text-sage">
                  {fb.source}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
