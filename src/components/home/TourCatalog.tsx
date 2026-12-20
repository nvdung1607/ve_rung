"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, Images, Mountain, Search, MapPin } from "lucide-react";
import type { Tour } from "@/types";
import { formatElevation, formatVnd, getDifficultyLabel } from "@/lib/utils";

export function TourCatalog({ tours }: { tours: Tour[] }) {
  const [durationFilter, setDurationFilter] = useState<string>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("featured");
  const [query, setQuery] = useState<string>("");

  const visibleTours = useMemo(() => {
    let list = tours.filter((t) => t.listedOnHomepage);

    if (durationFilter === "1") list = list.filter((t) => t.durationDays === 1);
    if (durationFilter === "2") list = list.filter((t) => t.durationDays === 2);
    if (durationFilter === "3") list = list.filter((t) => t.durationDays >= 3);

    if (difficultyFilter !== "all") {
      list = list.filter(
        (t) =>
          t.difficultyLevel === difficultyFilter ||
          t.difficultyCategories?.includes(difficultyFilter)
      );
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.region.toLowerCase().includes(q) ||
          t.badges.some((b) => b.toLowerCase().includes(q))
      );
    }

    if (sortBy === "elevation") {
      list = [...list].sort((a, b) => (b.elevationM ?? 0) - (a.elevationM ?? 0));
    } else if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.priceVnd - b.priceVnd);
    }

    return list;
  }, [tours, durationFilter, difficultyFilter, sortBy, query]);

  return (
    <section id="tours" className="bg-topo py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-ember">
              Danh mục hành trình
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-forest-dark sm:text-4xl">
              Chọn cung đường về rừng của bạn
            </h2>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm đỉnh núi, vùng miền..."
              className="w-full rounded-full border border-stone-border bg-white py-2.5 pl-10 pr-4 text-sm text-bark outline-none transition-colors focus:border-moss"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-border bg-white/80 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-sage">
              Thời lượng:
            </span>
            {[
              { id: "all", label: "Mọi lịch trình" },
              { id: "1", label: "Trong ngày" },
              { id: "2", label: "2 ngày" },
              { id: "3", label: "3 ngày" },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setDurationFilter(opt.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  durationFilter === opt.id
                    ? "bg-forest-dark text-white"
                    : "bg-stone-bg text-bark/85 hover:bg-moss/10"
                }`}
              >
                {opt.label}
              </button>
            ))}

            <span className="ml-2 mr-1 text-sm font-semibold text-sage">
              Độ khó:
            </span>
            {[
              { id: "all", label: "Tất cả" },
              { id: "nhe-nhang", label: "Nhẹ nhàng" },
              { id: "vua-suc", label: "Vừa sức" },
              { id: "thu-thach", label: "Thử thách" },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setDifficultyFilter(opt.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  difficultyFilter === opt.id
                    ? "bg-ember text-white"
                    : "bg-stone-bg text-bark/85 hover:bg-moss/10"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-moss">
              {visibleTours.length} cung phù hợp
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-full border border-stone-border bg-stone-bg px-4 py-1.5 text-sm font-medium text-bark outline-none"
            >
              <option value="featured">Sắp xếp: Nổi bật</option>
              <option value="elevation">Độ cao: Cao nhất</option>
              <option value="price-asc">Giá: Thấp đến cao</option>
            </select>
          </div>
        </div>

        {/* Grid */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTours.map((tour) => (
            <Link
              key={tour.id}
              href={`/tours/${tour.slug}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-stone-border bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-moss/40 hover:shadow-xl"
            >
              <div className="relative h-56 overflow-hidden bg-forest-dark">
                <img
                  src={tour.coverImage}
                  alt={tour.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/85 via-forest-dark/20 to-transparent" />

                <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                  {tour.badges.slice(0, 2).map((badge) => (
                    <span
                      key={badge}
                      className="rounded-full bg-forest-dark/80 px-2.5 py-1 text-[11px] font-medium text-stone-bg backdrop-blur-sm"
                    >
                      {badge}
                    </span>
                  ))}
                  {tour.originalPriceVnd && tour.originalPriceVnd > tour.priceVnd && (
                    <span className="rounded-full bg-ember px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                      -{Math.round(((tour.originalPriceVnd - tour.priceVnd) / tour.originalPriceVnd) * 100)}%
                    </span>
                  )}
                </div>

                {tour.gallery && tour.gallery.length > 1 && (
                  <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 font-mono text-xs font-semibold text-white backdrop-blur-sm">
                    <Images className="h-3 w-3 text-ember" />
                    {tour.gallery.length} ảnh
                  </span>
                )}

                <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between text-white">
                  <div>
                    <h3 className="font-serif text-xl font-bold leading-snug">{tour.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-bg/80">
                      <MapPin className="h-3 w-3 text-ember" />
                      <span className="line-clamp-1">{tour.region}</span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-white/15 px-2.5 py-1 font-mono text-xs font-semibold backdrop-blur-md">
                    {formatElevation(tour.elevationM)}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between text-sm text-sage">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-moss" />
                      {tour.durationLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Mountain className="h-4 w-4 text-ember" />
                      {getDifficultyLabel(tour.difficultyLevel)} · {tour.difficultyScore}/10
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-full ${
                          idx < Math.round(tour.difficultyScore)
                            ? "bg-ember"
                            : "bg-stone-border"
                        }`}
                      />
                    ))}
                  </div>

                  <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-bark/80">
                    {tour.subtitle}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-border/70 pt-4">
                  <div>
                    {tour.originalPriceVnd && (
                      <span className="block font-mono text-sm text-sage line-through">
                        {formatVnd(tour.originalPriceVnd)}
                      </span>
                    )}
                    <span className="font-mono text-xl font-bold text-forest-dark">
                      {formatVnd(tour.priceVnd)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-bg px-4 py-2 text-sm font-semibold text-forest-dark transition-colors group-hover:bg-ember group-hover:text-white">
                    Xem tour
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
