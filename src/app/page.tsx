import Link from "next/link";
import { ArrowRight, CloudSun, Compass, ShieldCheck, Trees } from "lucide-react";
import {
  get3DPeaks,
  getFeedbacks,
  getSiteSettings,
  getTours,
  getTripStories,
} from "@/lib/data-store";
import { PeakExplorer3D } from "@/components/home/PeakExplorer3D";
import { TourCatalog } from "@/components/home/TourCatalog";
import { JourneyTimeline } from "@/components/home/JourneyTimeline";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, tours, peaks3D, stories, feedbacks] = await Promise.all([
    getSiteSettings(),
    getTours(),
    get3DPeaks(),
    getTripStories(),
    getFeedbacks(),
  ]);

  return (
    <>
      {/* SECTION 1: HERO (1-to-1 structure with GLT: Badge, Headline, Slogan, Weather Teaser Pill, Dual CTAs, 3 KPIs, Layered Mountain Divider) */}
      <section className="relative overflow-hidden bg-forest-dark text-stone-bg">
        <img
          src={settings.heroImage}
          alt={settings.brandName}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-forest-dark/75 via-forest-dark/60 to-forest-dark" />

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-18 sm:px-6 sm:pt-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-stone-bg/20 bg-stone-bg/10 px-4 py-1.5 text-xs font-medium tracking-wide text-stone-bg backdrop-blur-md">
              <Trees className="h-3.5 w-3.5 text-ember" />
              {settings.heroBadge}
            </span>

            <h1 className="mt-5 font-serif text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-6xl">
              {settings.brandName}
              <span className="mt-1.5 block text-2xl font-normal italic text-stone-bg/80 sm:text-3xl">
                {settings.brandEnglish} · {settings.heroHeadline}
              </span>
            </h1>

            <blockquote className="mt-5 border-l-2 border-ember pl-4 font-serif text-base italic leading-relaxed text-stone-bg/90 sm:text-lg">
              &ldquo;{settings.slogan}&rdquo;
            </blockquote>

            {/* Inline Weather Teaser Pill (just like GLT Hero) */}
            <Link
              href="/thoi-tiet"
              className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-ember/40 bg-forest-mid/80 px-4 py-2 text-xs font-medium text-stone-bg backdrop-blur-md transition-colors hover:border-ember hover:bg-forest-mid"
            >
              <CloudSun className="h-4 w-4 text-ember" />
              <span>
                <strong className="text-white">Thời tiết & Săn mây 15 đỉnh Tây Bắc</strong> · Xem
                ngày đẹp nhất tuần này
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-ember" />
            </Link>

            {/* Dual CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#tours"
                className="inline-flex items-center gap-2 rounded-full bg-ember px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-ember-dark"
              >
                <Compass className="h-4 w-4" />
                Chọn tour trekking
              </a>
              <a
                href="#stories"
                className="inline-flex items-center gap-2 rounded-full border border-stone-bg/25 bg-stone-bg/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-ember hover:bg-stone-bg/15"
              >
                Xem nhật ký & cảm nhận
              </a>
            </div>
          </div>

          {/* 3 KPI Stats */}
          <div className="mt-14 grid max-w-2xl grid-cols-3 gap-4 border-t border-stone-bg/15 pt-8">
            {settings.stats.map((stat) => (
              <div key={stat.label}>
                <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-stone-bg/65">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Signature Layered Mountain Silhouette Divider */}
        <svg
          viewBox="0 0 1440 90"
          fill="none"
          preserveAspectRatio="none"
          className="relative -mb-px block h-12 w-full sm:h-16"
        >
          <path
            d="M0 90L140 38L310 64L520 18L740 56L960 22L1180 58L1340 30L1440 48V90H0Z"
            fill="#1A2E23"
            fillOpacity="0.65"
          />
          <path
            d="M0 90L190 48L380 70L610 28L830 62L1070 26L1280 56L1440 36V90H0Z"
            fill="#111D17"
          />
        </svg>
      </section>

      {/* SECTION 2: 3D PEAK EXPLORER */}
      <PeakExplorer3D peaks={peaks3D} tours={tours} />

      {/* SECTION 3: FILTERABLE TOUR CATALOG */}
      <TourCatalog tours={tours} />

      {/* SECTION 4: WHY VE RUNG (1-to-1 with GLT: Left full summit photo + Right 2x2 grid) */}
      <section className="border-y border-stone-border bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-3xl lg:col-span-5">
              <img
                src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1000&q=80"
                alt="Đi cùng Về Rừng"
                className="h-[440px] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/15 bg-forest-dark/75 p-4 text-white backdrop-blur-md">
                <p className="flex items-center gap-1.5 font-mono text-xs text-ember">
                  <ShieldCheck className="h-4 w-4" />
                  CAM KẾT NGUYÊN BẢN
                </p>
                <p className="mt-1 font-serif text-sm">
                  Nhóm nhỏ tối đa 12 khách · Trọn gói từ Hà Nội · Không phát sinh ẩn
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-ember">
                Vì sao chọn {settings.brandName}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-forest-dark sm:text-4xl">
                Đi cùng {settings.brandName} có gì khác?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-sage">
                Chúng tôi không tổ chức những chuyến chạy sô check-in ồn ào. Mỗi hành trình được
                chăm chút từ bữa cơm nóng, lán nghỉ ấm áp đến nhịp đi an toàn cho cả người mới.
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {settings.philosophy.map((item, idx) => (
                  <div
                    key={item.title}
                    className="rounded-3xl border border-stone-border bg-stone-bg/65 p-5 transition-colors hover:border-moss/40"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-forest-dark font-mono text-xs font-bold text-ember">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-3.5 font-serif text-lg font-bold text-forest-dark">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-bark/75">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: VERTICAL TIMELINE + FEEDBACKS + COMMUNITY GALLERY */}
      <JourneyTimeline stories={stories} feedbacks={feedbacks} />
    </>
  );
}
