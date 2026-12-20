import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Check,
  Clock,
  CloudSun,
  Compass,
  Images,
  MapPin,
  Mountain,
  ShieldAlert,
  Star,
  X,
} from "lucide-react";
import {
  getFeedbacks,
  getSiteSettings,
  getTourBySlug,
  getTours,
} from "@/lib/data-store";
import { formatElevation, formatVnd, getDifficultyLabel } from "@/lib/utils";
import { ElevationSimulator } from "@/components/tour/ElevationSimulator";
import { BookingSidebar } from "@/components/tour/BookingSidebar";
import { FaqAccordion } from "@/components/tour/FaqAccordion";
import { TourGallery } from "@/components/tour/TourGallery";
import { TourSubNav } from "@/components/tour/TourSubNav";
import { MobileStickyBar } from "@/components/tour/MobileStickyBar";

export const dynamic = "force-dynamic";

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [tour, allTours, settings, allFeedbacks] = await Promise.all([
    getTourBySlug(slug),
    getTours(),
    getSiteSettings(),
    getFeedbacks(),
  ]);

  if (!tour) {
    notFound();
  }

  const tourFeedbacks = allFeedbacks.filter((f) => f.tourSlug === tour.slug);
  const relatedTours = allTours
    .filter((t) => t.slug !== tour.slug && t.difficultyLevel === tour.difficultyLevel)
    .slice(0, 3);

  return (
    <div className="bg-stone-bg pb-28 lg:pb-20">
      {/* Scroll-Spy Sticky section sub-nav */}
      <TourSubNav
        priceVnd={tour.priceVnd}
        items={[
          { id: "overview", label: "Tổng quan" },
          { id: "gallery", label: `Hình ảnh (${tour.gallery?.length || 0})` },
          { id: "route", label: "Cung đường" },
          { id: "itinerary", label: "Lịch trình" },
          { id: "costs", label: "Chi phí" },
          { id: "faqs", label: "Lưu ý & FAQ" },
        ]}
      />

      {/* Hero */}
      <section id="overview" className="relative overflow-hidden bg-forest-dark text-white">
        <img
          src={tour.coverImage}
          alt={tour.name}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-dark via-forest-dark/60 to-forest-dark/40" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <nav className="mb-4 flex items-center gap-2 text-xs text-stone-bg/75">
            <Link href="/" className="hover:text-white">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/#tours" className="hover:text-white">
              Tours trekking
            </Link>
            <span>/</span>
            <span className="font-semibold text-white">{tour.name}</span>
          </nav>

          <div className="flex flex-wrap gap-2">
            {tour.badges.map((b) => (
              <span
                key={b}
                className="rounded-full bg-ember/90 px-3 py-1 text-xs font-semibold text-white"
              >
                {b}
              </span>
            ))}
          </div>

          <h1 className="mt-4 font-serif text-4xl font-bold sm:text-5xl">{tour.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-bg/85">
            <MapPin className="h-4 w-4 text-ember" />
            {tour.region}
          </p>

          <div className="mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-stone-bg/75">Độ cao</p>
              <p className="mt-1 font-mono text-xl font-bold">
                {formatElevation(tour.elevationM)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-stone-bg/75">Thời lượng</p>
              <p className="mt-1 font-mono text-xl font-bold">{tour.durationLabel}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-stone-bg/75">Độ khó</p>
              <p className="mt-1 font-mono text-xl font-bold">
                {tour.difficultyScore}/10
              </p>
              <p className="text-xs font-medium text-ember">{getDifficultyLabel(tour.difficultyLevel)}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-stone-bg/75">Quãng đường</p>
              <p className="mt-1 font-mono text-xl font-bold">
                {tour.distanceKm ? `${tour.distanceKm} km` : "Linh hoạt"}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#booking"
              className="inline-flex items-center gap-2 rounded-full bg-ember px-6 py-3 text-sm font-semibold text-white hover:bg-ember-dark"
            >
              <Compass className="h-4 w-4" />
              Đăng ký giữ chỗ
            </a>
            {tour.weatherPeakSlug && (
              <Link
                href={`/thoi-tiet?dinh=${tour.weatherPeakSlug}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md hover:border-ember"
              >
                <CloudSun className="h-4 w-4 text-ember" />
                Xem thời tiết & biển mây {tour.name}
              </Link>
            )}
            {tour.gallery && tour.gallery.length > 0 && (
              <a
                href="#gallery"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-forest-dark/60 px-5 py-3 text-sm font-semibold text-stone-bg backdrop-blur-md hover:border-ember hover:text-white"
              >
                <Images className="h-4 w-4 text-ember" />
                Xem {tour.gallery.length} ảnh cung đường
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-column body */}
      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left column */}
          <div className="space-y-10 lg:col-span-8">
            {/* Bento Photo Gallery + Fullscreen Lightbox */}
            <TourGallery images={tour.gallery || []} tourName={tour.name} />

            {/* Elevation Simulator */}
            <section id="route">
              <ElevationSimulator
                points={tour.elevationProfile || []}
                tourName={tour.name}
              />
            </section>

            {/* Editorial intro & Leader note */}
            <section className="rounded-3xl border border-stone-border bg-white p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-bold text-forest-dark">
                Đôi chút về {tour.name}
              </h2>
              <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-bark/90">
                {tour.description}
              </p>

              <div className="mt-6 rounded-2xl border border-ember/30 bg-ember/5 p-5">
                <div className="flex items-center gap-2 text-base font-bold text-forest-dark">
                  <ShieldAlert className="h-5 w-5 text-ember" />
                  Leader Về Rừng dặn trước khi đi
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-bark/85">
                  {tour.leaderNote}
                </p>
              </div>
            </section>

            {/* Itinerary */}
            <section id="itinerary" className="rounded-3xl border border-stone-border bg-white p-6 sm:p-8">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-ember">
                Lịch trình chi tiết
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-forest-dark">
                Hành trình từng chặng
              </h2>

              <div className="mt-6 space-y-6">
                {(tour.itinerary || []).map((day, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-stone-border bg-stone-bg/50 p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full bg-forest-dark px-3 py-1 font-mono text-xs font-semibold text-white">
                        {day.dayLabel}
                      </span>
                      <h3 className="font-serif text-base font-bold text-forest-dark">
                        {day.title}
                      </h3>
                    </div>
                    <ul className="mt-4 space-y-3 border-l-2 border-moss/25 pl-4">
                      {day.timeline.map((step, sIdx) => (
                        <li key={sIdx} className="text-[15px] leading-relaxed">
                          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-ember">
                            <Clock className="h-3.5 w-3.5" />
                            {step.time}
                          </span>
                          <p className="mt-0.5 text-bark/90">{step.activity}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* Costs */}
            <section id="costs" className="grid gap-5 md:grid-cols-2">
              <div className="rounded-3xl border border-emerald-200 bg-white p-6">
                <h3 className="font-serif text-xl font-bold text-forest-dark">
                  Chi phí đã bao gồm
                </h3>
                <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-bark/90">
                  {(tour.included || []).map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-stone-border bg-white p-6">
                <h3 className="font-serif text-xl font-bold text-forest-dark">
                  Chưa bao gồm
                </h3>
                <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-bark/85">
                  {(tour.excluded || []).map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <X className="mt-1 h-4 w-4 shrink-0 text-sage" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Tour-specific Feedbacks */}
            {tourFeedbacks.length > 0 && (
              <section className="rounded-3xl border border-stone-border bg-white p-6 sm:p-8">
                <h2 className="font-serif text-2xl font-bold text-forest-dark">
                  Cảm nhận khách đã đi {tour.name}
                </h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {tourFeedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className="rounded-2xl border border-stone-border bg-stone-bg/50 p-5"
                    >
                      <div className="flex gap-0.5 text-ember">
                        {Array.from({ length: fb.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-ember" />
                        ))}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-bark/85">
                        &ldquo;{fb.quote}&rdquo;
                      </p>
                      <p className="mt-3 text-xs font-semibold text-forest-dark">
                        {fb.authorName} ·{" "}
                        <span className="font-normal text-sage">{fb.tripDate}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FAQs */}
            <section id="faqs">
              <h2 className="mb-4 font-serif text-2xl font-bold text-forest-dark">
                Câu hỏi thường gặp
              </h2>
              <FaqAccordion faqs={tour.faqs || []} />
            </section>

            {/* Related tours */}
            {relatedTours.length > 0 && (
              <section>
                <h2 className="mb-4 font-serif text-2xl font-bold text-forest-dark">
                  Các cung đường cùng độ khó
                </h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {relatedTours.map((rt) => (
                    <Link
                      key={rt.id}
                      href={`/tours/${rt.slug}`}
                      className="group overflow-hidden rounded-2xl border border-stone-border bg-white"
                    >
                      <img
                        src={rt.coverImage}
                        alt={rt.name}
                        className="h-36 w-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="p-4">
                        <h3 className="font-serif text-base font-bold text-forest-dark">
                          {rt.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1 font-mono text-xs text-sage">
                          <Mountain className="h-3 w-3 text-ember" />
                          {formatElevation(rt.elevationM)} · {rt.durationLabel}
                        </p>
                        <p className="mt-2 font-mono text-sm font-bold text-moss">
                          {formatVnd(rt.priceVnd)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right column: Sticky Booking Form */}
          <div className="lg:col-span-4">
            <BookingSidebar tour={tour} settings={settings} />
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Booking Bar */}
      <MobileStickyBar priceVnd={tour.priceVnd} zaloPhone={settings.contact.zalo} />
    </div>
  );
}
