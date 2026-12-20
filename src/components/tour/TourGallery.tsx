"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";

const DEFAULT_CAPTIONS = [
  "Toàn cảnh sống núi và biển mây buổi sớm",
  "Lối mòn xuyên rừng nguyên sinh phủ rêu",
  "Khoảnh khắc chạm chóp đỉnh giữa mây trời",
  "Hoàng hôn buông xuống trên triền núi Tây Bắc",
  "Lán nghỉ ấm áp giữa không khí lạnh vùng cao",
  "Đường xuống núi qua rừng trúc và suối đá",
  "Bình minh nhuộm vàng biển mây dưới thung lũng",
  "Không gian tĩnh lặng tách biệt hoàn toàn phố thị",
];

export function TourGallery({
  images,
  tourName,
}: {
  images: string[];
  tourName: string;
}) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + images.length) % images.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, images.length]);

  if (!images || images.length === 0) return null;

  const previewPhotos = images.slice(0, 5);
  const remainingCount = Math.max(0, images.length - 5);

  return (
    <>
      <section
        id="gallery"
        className="rounded-3xl border border-stone-border bg-white p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-ember">
              Thư viện hình ảnh
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-forest-dark">
              Khoảnh khắc trên cung {tourName}
            </h2>
          </div>
          <button
            onClick={() => setLightboxIdx(0)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-border bg-stone-bg px-4 py-1.5 text-xs font-semibold text-forest-dark transition-colors hover:border-ember hover:text-ember"
          >
            <Images className="h-3.5 w-3.5" />
            Xem toàn bộ {images.length} ảnh
          </button>
        </div>

        {/* Bento Mosaic Grid */}
        <div className="mt-5 grid gap-3 sm:grid-cols-4 sm:grid-rows-2">
          {previewPhotos.map((img, idx) => {
            const isHero = idx === 0;
            const isLastWithMore = idx === 4 && remainingCount > 0;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className={`group relative overflow-hidden rounded-2xl bg-forest-dark text-left ${
                  isHero ? "h-64 sm:col-span-2 sm:row-span-2 sm:h-full" : "h-36 sm:h-40"
                }`}
              >
                <img
                  src={img}
                  alt={`${tourName} - Ảnh ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                {isLastWithMore && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-forest-dark/65 text-white backdrop-blur-[2px] transition-colors group-hover:bg-forest-dark/50">
                    <span className="font-mono text-2xl font-bold">+{remainingCount}</span>
                    <span className="text-xs font-medium">ảnh khác</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Additional thumbnail strip if > 5 photos */}
        {images.length > 5 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-stone-border opacity-80 transition-all hover:border-ember hover:opacity-100"
              >
                <img
                  src={img}
                  alt={`Thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Fullscreen Lightbox */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#09120D]/95 p-4 text-white backdrop-blur-md sm:p-6"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="flex w-full max-w-6xl items-center justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="font-serif text-base font-bold">{tourName}</p>
              <p className="font-mono text-xs text-stone-bg/65">
                Ảnh {lightboxIdx + 1} / {images.length} ·{" "}
                {DEFAULT_CAPTIONS[lightboxIdx % DEFAULT_CAPTIONS.length]}
              </p>
            </div>
            <button
              onClick={() => setLightboxIdx(null)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-ember"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="relative my-4 flex w-full max-w-5xl flex-1 items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() =>
                setLightboxIdx((lightboxIdx - 1 + images.length) % images.length)
              }
              className="absolute left-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-forest-dark/80 text-white hover:bg-ember sm:-left-4"
              aria-label="Ảnh trước"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <img
              src={images[lightboxIdx]}
              alt={`${tourName} ${lightboxIdx + 1}`}
              className="max-h-[70vh] w-auto rounded-2xl object-contain shadow-2xl"
            />

            <button
              onClick={() => setLightboxIdx((lightboxIdx + 1) % images.length)}
              className="absolute right-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-forest-dark/80 text-white hover:bg-ember sm:-right-4"
              aria-label="Ảnh tiếp theo"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          <div
            className="flex max-w-full gap-2 overflow-x-auto pb-1"
            onClick={(e) => e.stopPropagation()}
          >
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setLightboxIdx(idx)}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  idx === lightboxIdx
                    ? "border-ember opacity-100"
                    : "border-transparent opacity-50 hover:opacity-90"
                }`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
