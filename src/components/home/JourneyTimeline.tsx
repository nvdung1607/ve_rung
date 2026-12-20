"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, ChevronDown, ChevronUp, CloudSun, Images, Quote, Star, Users } from "lucide-react";
import type { CustomerFeedback, TripStory } from "@/types";

export function JourneyTimeline({
  stories,
  feedbacks,
}: {
  stories: TripStory[];
  feedbacks: CustomerFeedback[];
}) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showAllPhotos, setShowAllPhotos] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const communityPhotos = stories.flatMap((s) =>
    s.gallery.map((g) => ({
      url: g.url,
      caption: g.caption || s.tourName,
      tourName: s.tourName,
    }))
  );

  const visibleCommunityPhotos = showAllPhotos
    ? communityPhotos
    : communityPhotos.slice(0, 6);

  return (
    <section id="stories" className="bg-stone-bg py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + KPI Transparency Box (mirrors GLT's KPI Dashboard Box) */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-ember">
              Cộng đồng Về Rừng · Nhật ký thật
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-forest-dark sm:text-4xl">
              Hành trình đã qua & Cảm nhận người về rừng
            </h2>
          </div>
          <Link
            href="/nhat-ky"
            className="inline-flex items-center gap-1.5 rounded-full border border-moss/30 bg-white px-4 py-2 text-xs font-semibold text-forest-dark hover:border-ember hover:text-ember"
          >
            Xem toàn bộ nhật ký
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Vertical Chronological Timeline (mirrors GLT's vertical milestone timeline with 4-photo grids & Đọc tiếp) */}
        <div className="relative mt-10 border-l-2 border-ember/40 pl-6 sm:ml-4 sm:pl-10">
          <div className="space-y-10">
            {stories.map((story) => {
              const isExpanded = !!expandedIds[story.id];
              const photos = [
                story.coverImage,
                ...story.gallery.map((g) => g.url),
              ].slice(0, 4);

              return (
                <article
                  key={story.id}
                  className="relative rounded-3xl border border-stone-border bg-white p-6 shadow-sm"
                >
                  {/* Timeline node dot */}
                  <span className="absolute -left-[33px] top-7 flex h-4 w-4 items-center justify-center rounded-full border-2 border-stone-bg bg-ember shadow-sm sm:-left-[49px]" />

                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-dark px-3 py-1 font-mono font-semibold text-white">
                      <Calendar className="h-3 w-3 text-ember" />
                      {story.tripDate}
                    </span>
                    <Link
                      href={`/tours/${story.tourSlug}`}
                      className="rounded-full bg-moss/10 px-3 py-1 font-semibold text-moss hover:bg-moss hover:text-white"
                    >
                      {story.tourName}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-sage">
                      <Users className="h-3.5 w-3.5 text-ember" />
                      {story.guestCount} thành viên
                    </span>
                    <span className="inline-flex items-center gap-1 text-sage">
                      <CloudSun className="h-3.5 w-3.5 text-moss" />
                      {story.weatherSummary}
                    </span>
                  </div>

                  <h3 className="mt-3 font-serif text-xl font-bold text-forest-dark sm:text-2xl">
                    <Link href={`/nhat-ky/${story.slug}`} className="hover:text-moss">
                      {story.title}
                    </Link>
                  </h3>

                  <p className="mt-2 text-[15px] leading-relaxed text-bark/85">
                    {story.summary}
                  </p>

                  {isExpanded && (
                    <div className="mt-3 whitespace-pre-line rounded-2xl bg-stone-bg/60 p-4 text-[15px] leading-relaxed text-bark/85">
                      {story.content}
                    </div>
                  )}

                  <div className="mt-3.5 flex items-center gap-4">
                    <button
                      onClick={() => toggleExpand(story.id)}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-ember hover:underline"
                    >
                      {isExpanded ? (
                        <>
                          Thu gọn <ChevronUp className="h-4 w-4" />
                        </>
                      ) : (
                        <>
                          Đọc tiếp <ChevronDown className="h-4 w-4" />
                        </>
                      )}
                    </button>
                    <Link
                      href={`/nhat-ky/${story.slug}`}
                      className="text-sm font-semibold text-moss hover:underline"
                    >
                      Xem bài đầy đủ →
                    </Link>
                  </div>

                  {/* 4-photo grid per milestone */}
                  <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {photos.map((url, idx) => (
                      <div
                        key={idx}
                        className="overflow-hidden rounded-2xl border border-stone-border bg-forest-dark"
                      >
                        <img
                          src={url}
                          alt={`${story.title} ${idx + 1}`}
                          className="h-32 w-full object-cover transition-transform duration-300 hover:scale-105 sm:h-36"
                        />
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Verified Feedback Cards */}
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {feedbacks.slice(0, 3).map((fb) => (
            <div
              key={fb.id}
              className="flex flex-col justify-between rounded-3xl border border-stone-border bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5 text-ember">
                    {Array.from({ length: fb.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-ember" />
                    ))}
                  </div>
                  <Quote className="h-5 w-5 text-stone-border" />
                </div>
                <p className="mt-4 text-[15px] leading-relaxed text-bark/85">
                  &ldquo;{fb.quote}&rdquo;
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-stone-border/60 pt-4 text-sm">
                <div>
                  <p className="font-semibold text-forest-dark">{fb.authorName}</p>
                  <p className="text-xs text-sage">
                    {fb.tourName} · {fb.tripDate}
                  </p>
                </div>
                <span className="rounded-full bg-stone-bg px-3 py-1 font-mono text-xs uppercase text-sage">
                  {fb.source}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Community Photo Gallery (mirrors GLT's "Những chuyến đi trao quà / Xem thêm ảnh") */}
        {communityPhotos.length > 0 && (
          <div className="mt-14 rounded-3xl border border-stone-border bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl font-bold text-forest-dark">
                  Những chuyến đi đáng nhớ
                </h3>
                <p className="mt-1 text-xs text-sage">
                  Khoảnh khắc thật của cộng đồng Về Rừng trên khắp các đỉnh núi Tây Bắc
                </p>
              </div>
              {communityPhotos.length > 6 && (
                <button
                  onClick={() => setShowAllPhotos((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-border bg-stone-bg px-4 py-2 text-xs font-semibold text-forest-dark hover:border-ember hover:text-ember"
                >
                  <Images className="h-3.5 w-3.5" />
                  {showAllPhotos
                    ? "Thu gọn ảnh"
                    : `Xem thêm ${communityPhotos.length - 6} ảnh`}
                </button>
              )}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {visibleCommunityPhotos.map((p, idx) => (
                <div
                  key={idx}
                  className="group relative overflow-hidden rounded-2xl bg-forest-dark"
                >
                  <img
                    src={p.url}
                    alt={p.caption}
                    className="h-36 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm">
                    {p.tourName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
