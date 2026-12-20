"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toPng } from "html-to-image";
import {
  Check,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Download,
  Droplets,
  Info,
  Link2,
  Loader2,
  Mountain,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
} from "lucide-react";
import type { DailyForecast, PeakWeatherReport, SuitabilityLevel } from "@/lib/weather-engine";
import type { Tour } from "@/types";
import { formatElevation } from "@/lib/utils";

interface PeakTheme {
  accent: string;
  gradientFrom: string;
  gradientTo: string;
  artVariant: "pyramid" | "five" | "gentle" | "ridge" | "flowers" | "forest";
}

const PEAK_THEMES: Record<string, PeakTheme> = {
  fansipan: { accent: "#2563EB", gradientFrom: "#0C2340", gradientTo: "#1E4D7B", artVariant: "pyramid" },
  putaleng: { accent: "#DB2777", gradientFrom: "#2B1228", gradientTo: "#61214F", artVariant: "flowers" },
  "ky-quan-san": { accent: "#EA580C", gradientFrom: "#2C160C", gradientTo: "#733418", artVariant: "ridge" },
  "ta-lien-son-rang-cua": { accent: "#16A34A", gradientFrom: "#0E2417", gradientTo: "#1E5134", artVariant: "forest" },
  "ta-chi-nhu": { accent: "#7C3AED", gradientFrom: "#1E1438", gradientTo: "#462A7A", artVariant: "flowers" },
  "nhiu-co-san": { accent: "#0D9488", gradientFrom: "#0C2626", gradientTo: "#185452", artVariant: "ridge" },
  "lung-cung": { accent: "#DC2626", gradientFrom: "#2D1111", gradientTo: "#6E2323", artVariant: "forest" },
  "nam-kang-ho-tao": { accent: "#475569", gradientFrom: "#141A24", gradientTo: "#2E3B4E", artVariant: "ridge" },
  "phu-sa-phin": { accent: "#D97706", gradientFrom: "#2B1B0A", gradientTo: "#6B4214", artVariant: "ridge" },
  "lao-than": { accent: "#CA8A04", gradientFrom: "#271F08", gradientTo: "#634C10", artVariant: "gentle" },
  "ngu-chi-son": { accent: "#0284C7", gradientFrom: "#0C2133", gradientTo: "#1A4C73", artVariant: "five" },
  "sa-mu-u-bo": { accent: "#059669", gradientFrom: "#0C261D", gradientTo: "#18543F", artVariant: "forest" },
  "can-chu": { accent: "#4F46E5", gradientFrom: "#15163B", gradientTo: "#31337A", artVariant: "ridge" },
  "tay-con-linh": { accent: "#15803D", gradientFrom: "#0D2416", gradientTo: "#1E4F31", artVariant: "forest" },
  "nui-muoi": { accent: "#E11D48", gradientFrom: "#2D101B", gradientTo: "#6E1F3B", artVariant: "gentle" },
};

function getTheme(slug: string): PeakTheme {
  return (
    PEAK_THEMES[slug] || {
      accent: "#264234",
      gradientFrom: "#111D17",
      gradientTo: "#264234",
      artVariant: "pyramid",
    }
  );
}

function PeakVectorArt({ variant, accent }: { variant: PeakTheme["artVariant"]; accent: string }) {
  return (
    <svg
      viewBox="0 0 220 96"
      fill="none"
      preserveAspectRatio="xMaxYMax slice"
      className="h-full w-full"
    >
      <circle cx="176" cy="22" r="14" fill={accent} fillOpacity="0.32" />
      <circle cx="176" cy="22" r="6" fill="#FFF7ED" fillOpacity="0.65" />
      {variant === "five" ? (
        <>
          <path
            d="M20 96 L52 52 L66 70 L84 26 L98 60 L118 14 L132 56 L152 24 L166 64 L186 38 L210 96 Z"
            fill="white"
            fillOpacity="0.22"
          />
          <path
            d="M0 96 L40 66 L76 74 L118 52 L162 72 L220 58 L220 96 Z"
            fill="white"
            fillOpacity="0.14"
          />
        </>
      ) : variant === "gentle" ? (
        <>
          <path
            d="M0 96 Q70 28 145 50 T220 62 L220 96 Z"
            fill="white"
            fillOpacity="0.2"
          />
          <path
            d="M30 96 Q110 46 220 74 L220 96 Z"
            fill="white"
            fillOpacity="0.14"
          />
        </>
      ) : variant === "pyramid" ? (
        <>
          <path
            d="M24 96 L112 16 L196 96 Z"
            fill="white"
            fillOpacity="0.22"
          />
          <path
            d="M112 16 L118 6 L124 16 L118 22 Z"
            fill="#FFF7ED"
            fillOpacity="0.8"
          />
          <path
            d="M0 96 L64 52 L134 78 L220 42 L220 96 Z"
            fill="white"
            fillOpacity="0.14"
          />
        </>
      ) : (
        <>
          <path
            d="M10 96 L64 42 L96 62 L138 22 L176 58 L212 34 L220 96 Z"
            fill="white"
            fillOpacity="0.22"
          />
          <path
            d="M0 96 L48 64 L112 78 L168 48 L220 70 L220 96 Z"
            fill="white"
            fillOpacity="0.14"
          />
        </>
      )}
    </svg>
  );
}

function WeatherGlyph({ day, className = "h-5 w-5" }: { day: DailyForecast; className?: string }) {
  if (day.rainMm >= 1.5) return <CloudRain className={className} />;
  if (day.cloudsAtPeak >= 65) return <CloudFog className={className} />;
  if (day.clearSunPercent >= 70) return <Sun className={className} />;
  if (day.cloudsBelowPeak >= 50) return <CloudSun className={className} />;
  return <Cloud className={className} />;
}

function RingGauge({
  value,
  max = 100,
  size = 44,
  strokeWidth = 4.5,
  color = "#D96B27",
  trackColor = "rgba(226, 221, 210, 0.7)",
  textClass = "text-xs font-bold text-forest-dark",
  displayValue,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  textClass?: string;
  displayValue?: string;
}) {
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  const offset = circ - pct * circ;

  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex shrink-0 items-center justify-center"
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span className={`absolute font-mono leading-none ${textClass}`}>
        {displayValue ?? `${value}`}
      </span>
    </div>
  );
}

function suitabilityDotClass(s: SuitabilityLevel): string {
  if (s === "good") return "bg-emerald-500";
  if (s === "fair") return "bg-amber-400";
  return "bg-rose-500";
}

function suitabilityPillClass(s: SuitabilityLevel): string {
  if (s === "good") return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
  if (s === "fair") return "bg-amber-500/15 text-amber-800 border-amber-500/30";
  return "bg-rose-500/15 text-rose-700 border-rose-500/30";
}

function scoreColor(score: number): string {
  if (score >= 7.5) return "#10B981";
  if (score >= 5.0) return "#F59E0B";
  return "#F43F5E";
}

function formatDateShort(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export function WeatherDashboard({
  tours,
  initialReports = [],
}: {
  tours: Tour[];
  initialReports?: PeakWeatherReport[];
}) {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("dinh") || "fansipan";
  const initialDate = searchParams.get("ngay") || "";

  const matchedInitial =
    initialReports.find((r) => r.peak.slug === initialSlug) || initialReports[0];
  const resolvedInitialDate =
    matchedInitial && initialDate && matchedInitial.days.some((d) => d.date === initialDate)
      ? initialDate
      : matchedInitial?.bestDay.date || "";

  const [reports, setReports] = useState<PeakWeatherReport[]>(initialReports);
  const [loading, setLoading] = useState(initialReports.length === 0);
  const [error, setError] = useState("");
  const [selectedSlug, setSelectedSlug] = useState(matchedInitial?.peak.slug || initialSlug);
  const [horizon, setHorizon] = useState<7 | 10 | 16>(10);
  const [selectedDate, setSelectedDate] = useState(resolvedInitialDate);
  const [copied, setCopied] = useState(false);
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const detailCardRef = useRef<HTMLDivElement | null>(null);
  const overviewTableRef = useRef<HTMLDivElement | null>(null);
  const crossPeakRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialReports.length > 0) return;
    let active = true;
    fetch("/api/weather")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.error) {
          setError(data.error);
        } else {
          setReports(data.reports || []);
          const first =
            (data.reports || []).find((r: PeakWeatherReport) => r.peak.slug === initialSlug) ||
            data.reports?.[0];
          if (first) {
            setSelectedSlug(first.peak.slug);
            setSelectedDate(
              initialDate && first.days.some((d: { date: string }) => d.date === initialDate)
                ? initialDate
                : first.bestDay.date
            );
          }
        }
      })
      .catch(() => {
        if (active) setError("Không thể tải dữ liệu thời tiết từ Open-Meteo.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialReports.length, initialSlug, initialDate]);

  useEffect(() => {
    if (!selectedSlug || !selectedDate) return;
    const url = new URL(window.location.href);
    url.searchParams.set("dinh", selectedSlug);
    url.searchParams.set("ngay", selectedDate);
    window.history.replaceState({}, "", url.toString());
  }, [selectedSlug, selectedDate]);

  const activeReport = useMemo(
    () => reports.find((r) => r.peak.slug === selectedSlug) || reports[0],
    [reports, selectedSlug]
  );

  const activeDay = useMemo(() => {
    if (!activeReport) return null;
    return (
      activeReport.days.find((d) => d.date === selectedDate) ||
      activeReport.bestDay ||
      activeReport.days[0]
    );
  }, [activeReport, selectedDate]);

  const top5Peaks = useMemo(() => {
    return [...reports]
      .map((r) => {
        const windowDays = r.days.slice(0, horizon);
        const bestInWindow = windowDays.reduce((best, curr) =>
          curr.beautyScore > best.beautyScore ? curr : best
        );
        return { report: r, best: bestInWindow };
      })
      .sort((a, b) => b.best.beautyScore - a.best.beautyScore)
      .slice(0, 5);
  }, [reports, horizon]);

  const sameDayRanking = useMemo(() => {
    if (!activeDay) return [];
    return reports
      .map((r) => {
        const day = r.days.find((d) => d.date === activeDay.date) || r.days[0];
        return { peak: r.peak, day };
      })
      .sort((a, b) => b.day.beautyScore - a.day.beautyScore);
  }, [reports, activeDay]);

  const handleCopyLink = async () => {
    if (!activeReport || !activeDay) return;
    const url = `${window.location.origin}/thoi-tiet?dinh=${activeReport.peak.slug}&ngay=${activeDay.date}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportNodeAsPng = async (
    ref: React.RefObject<HTMLDivElement | null>,
    filename: string,
    key: string,
    bgColor = "#F5F2EB"
  ) => {
    if (!ref.current) return;
    setExportingKey(key);
    try {
      const dataUrl = await toPng(ref.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: bgColor,
      });
      const link = document.createElement("a");
      link.download = filename;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error(e);
    } finally {
      setExportingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-stone-bg text-forest-dark">
        <Loader2 className="h-8 w-8 animate-spin text-ember" />
        <p className="text-sm font-medium">Đang tải dữ liệu khí tượng Open-Meteo cho 15 đỉnh núi...</p>
      </div>
    );
  }

  if (error || !activeReport || !activeDay) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <CloudRain className="mx-auto h-10 w-10 text-ember" />
        <h2 className="mt-4 font-serif text-2xl font-bold text-forest-dark">
          Chưa tải được dữ liệu thời tiết
        </h2>
        <p className="mt-2 text-sm text-sage">{error || "Vui lòng thử tải lại trang."}</p>
      </div>
    );
  }

  const activeTheme = getTheme(activeReport.peak.slug);
  const horizonDays = activeReport.days.slice(0, horizon);
  const linkedTours = tours.filter((t) =>
    activeReport.peak.linkedTourSlugs.includes(t.slug)
  );
  const nowStamp = new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Compute bounds for temperature SVG polyline chart
  const minChartTemp = Math.floor(Math.min(...horizonDays.map((d) => d.tempMin)) - 2);
  const maxChartTemp = Math.ceil(Math.max(...horizonDays.map((d) => d.tempMax)) + 2);
  const tempSpan = Math.max(4, maxChartTemp - minChartTemp);
  const maxChartRain = Math.max(10, ...horizonDays.map((d) => d.rainMm));

  return (
    <div className="bg-[#EEF2F0] pb-24">
      {/* A. HERO BANNER (mirrors GLT dark atmospheric header with warm radial glow) */}
      <section className="relative overflow-hidden bg-forest-dark text-stone-bg">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-ember/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-moss/35 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <p className="inline-flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-[0.18em] text-amber-300">
            <CloudSun className="h-4 w-4 text-ember" />
            Thời tiết trên núi · Open-Meteo ECMWF / GFS
          </p>
          <h1 className="mt-2.5 font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Dự báo thời tiết và biển mây các đỉnh núi
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-bg/85">
            Ước tính nhiệt độ hiệu chỉnh theo độ cao thực tế từng đỉnh, khả năng săn biển mây bình
            minh / hoàng hôn và mức độ thuận lợi cho các cung trekking 2–3 ngày.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* B. TOP 5 ĐỈNH ĐẸP NHẤT 10/16 NGÀY TỚI (Top 1 dark hero card, Top 2-5 crisp white cards) */}
        <section>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 className="font-serif text-2xl font-bold text-forest-dark sm:text-3xl">
              Top tour đẹp nhất {horizon} ngày tới
            </h2>
            <p className="text-[15px] text-sage">
              Xếp theo điểm đẹp của ngày lên đỉnh: biển mây, nắng quang và độ thuận lợi
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {top5Peaks.map(({ report, best }, idx) => {
              const isTop1 = idx === 0;
              const peakCloudMax = Math.max(best.sunriseCloudSea, best.sunsetCloudSea);
              const cloudSession =
                best.sunriseCloudSea >= best.sunsetCloudSea ? "bình minh" : "hoàng hôn";

              return (
                <button
                  key={report.peak.slug}
                  onClick={() => {
                    setSelectedSlug(report.peak.slug);
                    setSelectedDate(best.date);
                  }}
                  className={`group flex flex-col justify-between rounded-3xl border p-5 text-left transition-all hover:-translate-y-1 ${
                    isTop1
                      ? "border-forest-dark bg-forest-dark text-white shadow-xl"
                      : "border-stone-border bg-white text-bark shadow-sm hover:border-ember/50 hover:shadow-md"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`font-mono text-xs font-bold uppercase tracking-wider ${
                            isTop1 ? "text-amber-300" : "text-ember"
                          }`}
                        >
                          TOP {idx + 1}
                        </span>
                        <h3 className="mt-0.5 font-serif text-xl font-bold leading-snug">
                          {report.peak.name}
                        </h3>
                        <p
                          className={`font-mono text-sm ${
                            isTop1 ? "text-stone-bg/70" : "text-sage"
                          }`}
                        >
                          {formatElevation(report.peak.elevationM)}
                        </p>
                      </div>

                      <div className={isTop1 ? "rounded-full bg-white p-1 shadow" : ""}>
                        <RingGauge
                          value={peakCloudMax}
                          size={50}
                          strokeWidth={4.5}
                          color="#D96B27"
                          displayValue={`${peakCloudMax}%`}
                          textClass="text-xs font-bold text-forest-dark"
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-extrabold">
                        {best.beautyScore}
                      </span>
                      <span
                        className={`font-mono text-sm ${
                          isTop1 ? "text-stone-bg/60" : "text-sage"
                        }`}
                      >
                        /10
                      </span>
                      <span
                        className={`ml-1 text-sm font-semibold ${
                          isTop1 ? "text-amber-300" : "text-ember"
                        }`}
                      >
                        {best.verdict}
                      </span>
                    </div>

                    <p
                      className={`mt-1.5 text-sm ${
                        isTop1 ? "text-stone-bg/80" : "text-sage"
                      }`}
                    >
                      {best.dayName}, {formatDateShort(best.date)} · {best.confidenceLabel.toLowerCase()}
                    </p>
                    <p
                      className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold ${
                        isTop1 ? "text-stone-bg" : "text-forest-dark"
                      }`}
                    >
                      {cloudSession === "bình minh" ? (
                        <Sunrise className="h-4 w-4 shrink-0 text-ember" />
                      ) : (
                        <Sunset className="h-4 w-4 shrink-0 text-ember" />
                      )}
                      {best.sunriseCloudLabel} lúc {cloudSession}
                    </p>

                    <div
                      className={`mt-3 space-y-1.5 border-t pt-3 text-sm ${
                        isTop1
                          ? "border-stone-bg/15 text-stone-bg/85"
                          : "border-stone-border/70 text-bark/80"
                      }`}
                    >
                      <p className="flex items-center gap-2">
                        <WeatherGlyph day={best} className="h-4 w-4 shrink-0 text-ember" />
                        {best.skyCondition}
                      </p>
                      <p className="flex items-center gap-2 font-mono">
                        <Thermometer className="h-4 w-4 shrink-0 text-ember" />
                        {Math.round(best.tempMin)}° – {Math.round(best.tempMax)}°C
                      </p>
                      <p className="flex items-center gap-2">
                        <CloudRain className="h-4 w-4 shrink-0 text-sky-400" />
                        {best.rainMm > 0 ? `Mưa ${best.rainMm} mm` : "Không mưa"}
                      </p>
                      <p className="flex items-center gap-2 font-mono">
                        <Wind className="h-4 w-4 shrink-0 text-emerald-400" />
                        Gió giật {best.windGustMax} km/h
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <span
                      className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${
                        isTop1
                          ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                          : suitabilityPillClass(best.suitability)
                      }`}
                    >
                      {best.suitabilityLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* C. TWO-COLUMN MAIN WORKSPACE */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* LEFT SIDEBAR: 15 Peak Cards with unique color + masked SVG art */}
          <aside className="lg:col-span-4">
            <p className="mb-3 font-mono text-sm font-bold uppercase tracking-[0.14em] text-forest-dark">
              Chọn đỉnh núi ({reports.length})
            </p>
            <div className="space-y-3 lg:max-h-[1220px] lg:overflow-y-auto lg:pr-1">
              {reports.map((r) => {
                const isActive = r.peak.slug === activeReport.peak.slug;
                const theme = getTheme(r.peak.slug);
                const today = r.days[0];

                return (
                  <button
                    key={r.peak.slug}
                    onClick={() => {
                      setSelectedSlug(r.peak.slug);
                      setSelectedDate(r.bestDay.date);
                    }}
                    style={
                      isActive
                        ? {
                            background: `linear-gradient(120deg, ${theme.gradientFrom}, ${theme.gradientTo})`,
                            borderColor: theme.accent,
                          }
                        : undefined
                    }
                    className={`relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border p-4 text-left transition-all ${
                      isActive
                        ? "text-white shadow-lg"
                        : "border-stone-border bg-white text-bark hover:border-moss/50 hover:shadow-sm"
                    }`}
                  >
                    {/* Masked custom SVG mountain vector art on right half */}
                    <div
                      style={{
                        WebkitMaskImage:
                          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 45%, #000 100%)",
                        maskImage:
                          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 45%, #000 100%)",
                      }}
                      className={`pointer-events-none absolute inset-y-0 right-0 w-[52%] ${
                        isActive ? "opacity-85" : "opacity-25"
                      }`}
                    >
                      <PeakVectorArt variant={theme.artVariant} accent={theme.accent} />
                    </div>

                    {/* Left colored weather icon badge */}
                    <div
                      style={{ backgroundColor: theme.accent }}
                      className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                    >
                      <WeatherGlyph day={today} className="h-6 w-6" />
                    </div>

                    <div className="relative z-10 min-w-0 flex-1">
                      <p className="truncate font-serif text-lg font-bold">{r.peak.name}</p>
                      <p
                        className={`mt-0.5 font-mono text-sm ${
                          isActive ? "text-white/85" : "text-sage"
                        }`}
                      >
                        {formatElevation(r.peak.elevationM)} · hôm nay{" "}
                        {Math.round(today.tempMin)}°–{Math.round(today.tempMax)}°
                      </p>
                      <p
                        style={!isActive ? { color: theme.accent } : undefined}
                        className={`mt-1 truncate text-sm font-semibold ${
                          isActive ? "text-amber-200" : ""
                        }`}
                      >
                        Biển mây {r.bestCloudDay.percent}% · {r.bestCloudDay.session}{" "}
                        {r.bestCloudDay.day.dayName} {formatDateShort(r.bestCloudDay.day.date)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* RIGHT MAIN PANEL */}
          <div className="space-y-6 lg:col-span-8">
            {/* 1. Sticky Top Bar */}
            <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-border bg-stone-bg/95 px-4 py-3 shadow-sm backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <span
                  style={{ backgroundColor: activeTheme.accent }}
                  className="h-3 w-3 rounded-full"
                />
                <span className="font-mono text-sm font-bold uppercase tracking-wider text-forest-dark">
                  Dự báo {activeReport.peak.name}
                </span>
                <button
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-border bg-white px-3.5 py-1.5 text-xs font-semibold text-bark hover:border-ember hover:text-ember"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Đã chép" : "Chép link"}
                </button>
              </div>

              <div className="inline-flex rounded-full border border-stone-border bg-white p-0.5">
                {([7, 10, 16] as const).map((h) => (
                  <button
                    key={h}
                    onClick={() => setHorizon(h)}
                    className={`rounded-full px-4 py-1.5 font-mono text-sm font-semibold transition-colors ${
                      horizon === h
                        ? "bg-ember text-white shadow-sm"
                        : "text-bark/75 hover:text-forest-dark"
                    }`}
                  >
                    {h} ngày
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Horizontal Day Strip (Vertical day pills with 2 mini circular rings + bottom status dot) */}
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {horizonDays.map((d) => {
                const selected = d.date === activeDay.date;
                return (
                  <button
                    key={d.date}
                    onClick={() => setSelectedDate(d.date)}
                    className={`flex min-w-[116px] shrink-0 flex-col items-center rounded-2xl border bg-white px-3 py-3.5 text-center transition-all ${
                      selected
                        ? "border-ember ring-2 ring-ember/80 shadow-md"
                        : "border-stone-border hover:border-moss/50"
                    } ${d.dayIndex >= 10 ? "opacity-75" : ""}`}
                  >
                    <span className="font-mono text-sm font-bold text-forest-dark">
                      {d.dayIndex === 0 ? "Nay" : d.dayName}
                    </span>
                    <span className="font-mono text-xs text-sage">
                      {formatDateShort(d.date)}
                    </span>

                    <div className="my-2 text-moss">
                      <WeatherGlyph day={d} className="h-6 w-6" />
                    </div>

                    <p className="font-mono text-sm font-bold text-forest-dark">
                      {Math.round(d.tempMax)}°{" "}
                      <span className="font-normal text-sage">{Math.round(d.tempMin)}°</span>
                    </p>
                    <p className="mt-0.5 text-xs text-sage">
                      {d.rainMm > 0 ? `${d.rainMm} mm` : "Không mưa"}
                    </p>

                    <span
                      style={{
                        backgroundColor: `${scoreColor(d.beautyScore)}1A`,
                        color: scoreColor(d.beautyScore),
                      }}
                      className="mt-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold"
                    >
                      {d.beautyScore}/10
                    </span>

                    {/* 2 mini sunrise & sunset circular rings */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex flex-col items-center">
                        <RingGauge
                          value={d.sunriseCloudSea}
                          size={38}
                          strokeWidth={3.5}
                          color="#D96B27"
                          textClass="text-[11px] font-bold text-forest-dark"
                        />
                        <Sunrise className="mt-1 h-3.5 w-3.5 text-ember" />
                      </div>
                      <div className="flex flex-col items-center">
                        <RingGauge
                          value={d.sunsetCloudSea}
                          size={38}
                          strokeWidth={3.5}
                          color="#264234"
                          textClass="text-[11px] font-bold text-forest-dark"
                        />
                        <Sunset className="mt-1 h-3.5 w-3.5 text-moss" />
                      </div>
                    </div>

                    <span
                      className={`mt-2 h-2.5 w-2.5 rounded-full ${suitabilityDotClass(d.suitability)}`}
                    />
                  </button>
                );
              })}
            </div>

            {/* 3. SELECTED DAY DETAIL CARD + Floating Lưu ảnh Button */}
            <div className="relative">
              <div className="mb-2 flex justify-end">
                <button
                  onClick={() =>
                    exportNodeAsPng(
                      detailCardRef,
                      `ve-rung-${activeReport.peak.slug}-${activeDay.date}.png`,
                      "detail"
                    )
                  }
                  disabled={exportingKey === "detail"}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ember px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-ember-dark disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exportingKey === "detail" ? "Đang xuất ảnh..." : "Lưu ảnh thẻ này"}
                </button>
              </div>

              <article
                ref={detailCardRef}
                className="overflow-hidden rounded-3xl border border-stone-border bg-white shadow-md"
              >
                {/* Rich Dark Gradient Banner Header */}
                <div
                  style={{
                    background: `linear-gradient(125deg, ${activeTheme.gradientFrom}, ${activeTheme.gradientTo})`,
                  }}
                  className="relative overflow-hidden p-6 text-white"
                >
                  <div
                    style={{
                      WebkitMaskImage:
                        "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 45%, #000 100%)",
                      maskImage:
                        "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 45%, #000 100%)",
                    }}
                    className="pointer-events-none absolute inset-y-0 right-0 w-[55%] opacity-65"
                  >
                    <PeakVectorArt variant={activeTheme.artVariant} accent={activeTheme.accent} />
                  </div>

                  <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-3xl font-bold">{activeReport.peak.name}</h2>
                      <p className="mt-2 flex flex-wrap items-center gap-2.5 text-sm text-white/90">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Mountain className="h-4 w-4 text-amber-300" />
                          {formatElevation(activeReport.peak.elevationM)}
                        </span>
                        <span>·</span>
                        <span>
                          {activeDay.dayName}, {formatDateShort(activeDay.date)}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <WeatherGlyph day={activeDay} className="h-4 w-4 text-amber-300" />
                          {activeDay.skyCondition}
                        </span>
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur-sm">
                          {activeDay.suitabilityLabel}
                        </span>
                        <span className="rounded-full border border-white/20 bg-black/20 px-3.5 py-1 text-xs text-white/90 backdrop-blur-sm">
                          {activeDay.confidenceLabel}
                        </span>
                      </div>
                    </div>

                    {/* Right Dark Translucent Score Badge */}
                    <div className="flex flex-col items-center rounded-2xl border border-white/15 bg-black/30 px-4 py-3 backdrop-blur-md">
                      <RingGauge
                        value={activeDay.beautyScore}
                        max={10}
                        size={54}
                        strokeWidth={4.5}
                        color={scoreColor(activeDay.beautyScore)}
                        trackColor="rgba(255,255,255,0.2)"
                        displayValue={`${activeDay.beautyScore}`}
                        textClass="text-base font-extrabold text-white"
                      />
                      <span className="mt-1.5 text-xs font-semibold text-amber-200">
                        {activeDay.verdict}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {/* Sunrise & Sunset 2-Column Comparison Cards */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      {
                        label: "BÌNH MINH",
                        score: activeDay.sunriseCloudSea,
                        headline: activeDay.sunriseCloudLabel,
                        timeLabel: "Mặt trời mọc",
                        time: activeDay.sunrise,
                        below: activeDay.sunriseCloudsBelow,
                        atPeak: activeDay.sunriseCloudsAtPeak,
                        sun: activeDay.sunriseClearSun,
                        ringColor: "#D96B27",
                      },
                      {
                        label: "HOÀNG HÔN",
                        score: activeDay.sunsetCloudSea,
                        headline: activeDay.sunsetCloudLabel,
                        timeLabel: "Mặt trời lặn",
                        time: activeDay.sunset,
                        below: activeDay.sunsetCloudsBelow,
                        atPeak: activeDay.sunsetCloudsAtPeak,
                        sun: activeDay.sunsetClearSun,
                        ringColor: "#264234",
                      },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-2xl border border-stone-border bg-stone-bg/80 p-5"
                      >
                        <div className="flex items-center gap-3.5">
                          <RingGauge
                            value={s.score}
                            size={54}
                            strokeWidth={4.5}
                            color={s.ringColor}
                            displayValue={`${s.score}%`}
                            textClass="text-xs font-bold text-forest-dark"
                          />
                          <div>
                            <p className="font-mono text-xs font-bold uppercase tracking-wider text-sage">
                              {s.label}
                            </p>
                            <p className="font-serif text-lg font-bold text-forest-dark">
                              {s.headline}
                            </p>
                          </div>
                        </div>

                        <dl className="mt-4 space-y-2 border-t border-stone-border/70 pt-3 text-[15px]">
                          <div className="flex justify-between">
                            <dt className="text-sage">{s.timeLabel}</dt>
                            <dd className="font-mono font-bold text-forest-dark">{s.time}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-sage">Mây dưới đỉnh</dt>
                            <dd className="font-mono font-bold text-forest-dark">{s.below}%</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-sage">Mây ngang đỉnh</dt>
                            <dd className="font-mono font-bold text-forest-dark">{s.atPeak}%</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-sage">Nắng đẹp</dt>
                            <dd className="font-mono font-bold text-forest-dark">{s.sun}%</dd>
                          </div>
                        </dl>
                      </div>
                    ))}
                  </div>

                  {/* 4-Column Weather Stats Grid */}
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl bg-stone-bg/80 p-4">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-sage">
                        <Thermometer className="h-4 w-4 text-ember" /> Nhiệt độ
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-forest-dark">
                        {Math.round(activeDay.tempMin)}°–{Math.round(activeDay.tempMax)}°
                      </p>
                    </div>
                    <div className="rounded-2xl bg-stone-bg/80 p-4">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-sage">
                        <CloudRain className="h-4 w-4 text-sky-600" /> Mưa · {activeDay.rainProb}%
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-forest-dark">
                        {activeDay.rainMm} mm
                      </p>
                    </div>
                    <div className="rounded-2xl bg-stone-bg/80 p-4">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-sage">
                        <Wind className="h-4 w-4 text-moss" /> Gió giật km/h
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-forest-dark">
                        {activeDay.windGustMax}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-stone-bg/80 p-4">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-sage">
                        <Droplets className="h-4 w-4 text-cyan-600" /> Độ ẩm
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-forest-dark">
                        {activeDay.humidityAvg}%
                      </p>
                    </div>
                  </div>

                  {/* Hourly Rain Bar Chart (collapses to compact pill if 0 mm) */}
                  <div className="mt-5">
                    {activeDay.rainMm <= 0 ? (
                      <div className="rounded-xl bg-stone-bg px-4 py-3 text-sm text-sage">
                        <strong className="text-forest-dark">Mưa theo giờ:</strong> không mưa cả
                        ngày
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-stone-border bg-stone-bg/50 p-4">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-forest-dark">Mưa theo giờ</span>
                          <span className="font-mono text-xs text-sage">
                            tổng {activeDay.rainMm} mm · to nhất lúc {activeDay.peakRainHour}h
                          </span>
                        </div>
                        <div className="mt-3 flex h-16 items-end gap-1">
                          {activeDay.hourly.map((h) => {
                            const maxH = Math.max(
                              2,
                              ...activeDay.hourly.map((x) => x.rainMm)
                            );
                            const pct = h.rainMm > 0 ? Math.max(12, (h.rainMm / maxH) * 100) : 4;
                            return (
                              <span
                                key={h.hour}
                                style={{ height: `${pct}%` }}
                                title={`${h.hour}: ${h.rainMm} mm`}
                                className={`flex-1 rounded-t ${
                                  h.rainMm > 0 ? "bg-sky-500" : "bg-stone-border/70"
                                }`}
                              />
                            );
                          })}
                        </div>
                        <div className="mt-1.5 flex justify-between font-mono text-xs text-sage">
                          <span>0h</span>
                          <span>6h</span>
                          <span>12h</span>
                          <span>18h</span>
                          <span>23h</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hourly Cloud-Sea 24h Bar Chart */}
                  <div className="mt-4 rounded-2xl border border-stone-border bg-stone-bg/50 p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-forest-dark">Biển mây trên đỉnh</span>
                      <span className="font-mono text-xs text-sage">
                        cao nhất {activeDay.peakCloudPercent}% · lúc {activeDay.peakCloudHour} giờ
                      </span>
                    </div>
                    <div className="mt-3 flex h-18 items-end gap-1">
                      {activeDay.hourly.map((h) => {
                        const isDaylight = h.hourNum >= 5 && h.hourNum <= 18;
                        return (
                          <span
                            key={h.hour}
                            style={{ height: `${Math.max(8, h.cloudSea)}%` }}
                            title={`${h.hour}: ${h.cloudSea}%`}
                            className={`flex-1 rounded-t ${
                              isDaylight ? "bg-ember" : "bg-ember/30"
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-xs text-sage">
                      <span>0h</span>
                      <span>6h</span>
                      <span>12h</span>
                      <span>18h</span>
                      <span>23h</span>
                    </div>
                  </div>

                  {/* Tactical Advice */}
                  <p className="mt-4 border-t border-stone-border pt-4 text-base leading-relaxed text-bark/90">
                    {activeDay.advice}
                  </p>

                  {/* 7-Day Mini Summary Strip + Brand Watermark (built into PNG export!) */}
                  <div className="mt-5 rounded-2xl bg-stone-bg p-4">
                    <div className="grid grid-cols-7 gap-1.5">
                      {activeReport.days.slice(0, 7).map((d) => {
                        const isSel = d.date === activeDay.date;
                        return (
                          <button
                            key={d.date}
                            onClick={() => setSelectedDate(d.date)}
                            className={`flex flex-col items-center rounded-xl py-2.5 text-center transition-colors ${
                              isSel
                                ? "bg-forest-dark text-white shadow"
                                : "hover:bg-white"
                            }`}
                          >
                            <span className="font-mono text-xs opacity-80">
                              {d.dayName} {formatDateShort(d.date)}
                            </span>
                            <div className="my-1">
                              <WeatherGlyph day={d} className="h-4 w-4" />
                            </div>
                            <span className="font-mono text-sm font-bold">{d.beautyScore}</span>
                            <span
                              className={`mt-1 h-2 w-2 rounded-full ${suitabilityDotClass(
                                d.suitability
                              )}`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-sage">
                      <span>Số mỗi ngày: điểm đẹp /10 · chấm màu: mức thuận lợi</span>
                      <span className="font-mono font-semibold text-forest-dark">
                        verung.vn · {nowStamp}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* 4. DARK 10/16-DAY OVERVIEW TABLE */}
            <div
              ref={overviewTableRef}
              className="overflow-hidden rounded-3xl bg-forest-dark text-stone-bg shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-bg/10 px-6 py-5">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-white">
                    Tổng quan {horizon} ngày · {activeReport.peak.name}
                  </h3>
                  <p className="mt-1 text-sm text-stone-bg/70">
                    Bấm vào bất kỳ ngày nào để xem chi tiết từng giờ phía trên
                  </p>
                </div>
                <button
                  onClick={() =>
                    exportNodeAsPng(
                      overviewTableRef,
                      `ve-rung-tong-quan-${activeReport.peak.slug}.png`,
                      "overview",
                      "#111D17"
                    )
                  }
                  disabled={exportingKey === "overview"}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ember px-4 py-2 text-sm font-semibold text-white hover:bg-ember-dark"
                >
                  <Download className="h-4 w-4" />
                  {exportingKey === "overview" ? "Đang xuất..." : "Lưu ảnh"}
                </button>
              </div>

              <div className="divide-y divide-stone-bg/10">
                {horizonDays.map((d) => {
                  const isSel = d.date === activeDay.date;
                  return (
                    <div
                      key={d.date}
                      onClick={() => setSelectedDate(d.date)}
                      className={`cursor-pointer px-5 py-4 transition-colors ${
                        isSel ? "bg-forest-mid" : "hover:bg-white/5"
                      } ${d.dayIndex >= 10 ? "opacity-65" : ""}`}
                    >
                      <div className="grid items-center gap-3 sm:grid-cols-12">
                        <div className="flex items-center justify-between sm:col-span-3 sm:block">
                          <p className="font-mono text-sm font-bold text-white">
                            {d.dayIndex === 0 ? "Hôm nay" : d.dayName} · {formatDateShort(d.date)}
                          </p>
                          <span className="mt-1 inline-block rounded-full bg-white/10 px-3 py-0.5 text-xs font-medium text-amber-200">
                            {d.shortTag}
                          </span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 sm:col-span-9">
                          <div className="rounded-xl bg-ember/15 px-2.5 py-2 text-center">
                            <p className="text-xs text-stone-bg/75">Bình minh</p>
                            <p className="font-mono text-base font-bold text-amber-200">
                              {d.sunriseCloudSea}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-white/10 px-2.5 py-2 text-center">
                            <p className="text-xs text-stone-bg/75">Hoàng hôn</p>
                            <p className="font-mono text-base font-bold text-white">
                              {d.sunsetCloudSea}%
                            </p>
                          </div>
                          <div
                            className={`rounded-xl px-2.5 py-2 text-center ${
                              d.rainMm > 0 ? "bg-sky-500/20" : "bg-white/5"
                            }`}
                          >
                            <p className="text-xs text-stone-bg/75">Mưa</p>
                            <p className="font-mono text-base font-bold text-sky-200">
                              {d.rainMm}mm
                            </p>
                          </div>
                          <div
                            style={{ backgroundColor: `${scoreColor(d.beautyScore)}28` }}
                            className="rounded-xl px-2.5 py-2 text-center"
                          >
                            <p className="text-xs text-stone-bg/85">Điểm đẹp</p>
                            <p className="font-mono text-base font-bold text-white">
                              {d.beautyScore}/10
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-sm text-stone-bg/70">
                        <span>Mây ngang đỉnh sáng: {d.sunriseCloudsAtPeak}%</span>
                        <span>Ẩm: {d.humidityAvg}%</span>
                        <span>
                          Nhiệt: {Math.round(d.tempMin)}°–{Math.round(d.tempMax)}°C
                        </span>
                        <span>Gió giật: {d.windGustMax} km/h</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="border-t border-stone-bg/10 px-6 py-3.5 text-xs text-stone-bg/60">
                Ngày mờ là dự báo xa (từ ngày thứ 11 trở đi), chỉ mang tính xu hướng.
              </p>
            </div>

            {/* 5. CROSS-PEAK COMPARISON: "Ngày này đi đỉnh nào đẹp?" */}
            <div
              ref={crossPeakRef}
              className="rounded-3xl border border-stone-border bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-forest-dark">
                    Ngày {activeDay.dayName}, {formatDateShort(activeDay.date)} đi đỉnh nào đẹp?
                  </h3>
                  <p className="mt-1 text-sm text-sage">
                    Xếp hạng 15 đỉnh Tây Bắc & Đông Bắc theo điểm săn mây & thời tiết
                  </p>
                </div>
                <button
                  onClick={() =>
                    exportNodeAsPng(
                      crossPeakRef,
                      `ve-rung-xep-hang-${activeDay.date}.png`,
                      "ranking"
                    )
                  }
                  disabled={exportingKey === "ranking"}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-border bg-stone-bg px-4 py-2 text-sm font-semibold text-forest-dark hover:border-ember hover:text-ember"
                >
                  <Download className="h-4 w-4" />
                  {exportingKey === "ranking" ? "Đang xuất..." : "Lưu ảnh"}
                </button>
              </div>

              <div className="mt-4 divide-y divide-stone-border/60">
                {sameDayRanking.map(({ peak, day }, idx) => {
                  const isSelPeak = peak.slug === activeReport.peak.slug;
                  const t = getTheme(peak.slug);
                  return (
                    <button
                      key={peak.slug}
                      onClick={() => setSelectedSlug(peak.slug)}
                      className={`flex w-full items-center justify-between gap-3 px-2.5 py-3.5 text-left transition-colors ${
                        isSelPeak ? "rounded-xl bg-stone-bg font-semibold" : "hover:bg-stone-bg/50"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          style={{ backgroundColor: t.accent }}
                          className="h-8 w-1.5 shrink-0 rounded-full"
                        />
                        <span className="w-6 font-mono text-sm font-bold text-sage">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-forest-dark">
                              {peak.name}
                            </span>
                            <span className="rounded-full bg-stone-bg px-2.5 py-0.5 text-xs font-semibold text-moss">
                              {day.shortTag}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-sm text-sage">
                            Sáng {day.sunriseCloudSea}% · Chiều {day.sunsetCloudSea}% · Mưa{" "}
                            {day.rainMm}mm
                          </p>
                        </div>
                      </div>

                      <span
                        style={{
                          backgroundColor: `${scoreColor(day.beautyScore)}1A`,
                          color: scoreColor(day.beautyScore),
                        }}
                        className="shrink-0 rounded-xl px-3.5 py-1.5 font-mono text-base font-extrabold"
                      >
                        {day.beautyScore}/10
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. 2-CARD SUMMARY ROW + 3 SVG TREND CHARTS ("Diễn biến 10 ngày tới") */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-3xl bg-forest-dark p-5 text-white">
                <RingGauge
                  value={activeReport.bestCloudDay.percent}
                  size={60}
                  strokeWidth={5}
                  color="#D96B27"
                  trackColor="rgba(255,255,255,0.16)"
                  displayValue={`${activeReport.bestCloudDay.percent}%`}
                  textClass="text-sm font-extrabold text-white"
                />
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                    Dễ gặp biển mây nhất
                  </p>
                  <p className="mt-1 font-serif text-lg font-bold">
                    {activeReport.bestCloudDay.day.dayName},{" "}
                    {formatDateShort(activeReport.bestCloudDay.day.date)}
                  </p>
                  <p className="text-sm text-stone-bg/80">
                    Lúc {activeReport.bestCloudDay.session} · {activeReport.peak.name}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-3xl border border-stone-border bg-white p-5">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-sage">
                    Số ngày thuận lợi để leo (10 ngày tới)
                  </p>
                  <p className="mt-1 font-mono text-3xl font-extrabold text-forest-dark">
                    {activeReport.goodDaysCount10}{" "}
                    <span className="text-base font-normal text-sage">/ 10 ngày</span>
                  </p>
                </div>
                <div className="mt-3 flex gap-1.5">
                  {activeReport.days.slice(0, 10).map((d) => (
                    <span
                      key={d.date}
                      title={`${d.dayName} ${formatDateShort(d.date)}: ${d.suitabilityLabel}`}
                      className={`h-3 flex-1 rounded-full ${suitabilityDotClass(d.suitability)}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* 3 Custom SVG Trend Charts */}
            <div className="space-y-5 rounded-3xl border border-stone-border bg-white p-6 shadow-sm">
              <h3 className="font-serif text-2xl font-bold text-forest-dark">
                Diễn biến {horizon} ngày tới — {activeReport.peak.name}
              </h3>

              {/* Chart 1: Cloud-Sea % grouped bars */}
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-forest-dark">Khả năng biển mây (%)</span>
                  <div className="flex gap-3 text-xs text-sage">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-ember" /> Bình minh
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Hoàng hôn
                    </span>
                  </div>
                </div>
                <svg viewBox="0 0 720 140" className="h-auto w-full">
                  {[0, 50, 100].map((v) => {
                    const y = 112 - (v / 100) * 96;
                    return (
                      <g key={v}>
                        <line x1="28" y1={y} x2="712" y2={y} stroke="#E2DDD2" strokeDasharray="3 3" />
                        <text x="2" y={y + 3} fontSize="11" fill="#5F6B64" fontFamily="monospace">
                          {v}
                        </text>
                      </g>
                    );
                  })}
                  {horizonDays.map((d, i) => {
                    const step = 676 / horizonDays.length;
                    const x0 = 32 + i * step;
                    const op = d.dayIndex <= 2 ? 1 : d.dayIndex <= 5 ? 0.8 : 0.55;
                    const hSun = (d.sunriseCloudSea / 100) * 96;
                    const hSet = (d.sunsetCloudSea / 100) * 96;
                    const bw = Math.max(6, Math.min(14, step * 0.32));
                    const isSel = d.date === activeDay.date;
                    return (
                      <g key={d.date} onClick={() => setSelectedDate(d.date)} className="cursor-pointer">
                        {isSel && (
                          <rect x={x0} y="8" width={step - 2} height="122" rx="6" fill="#D96B27" fillOpacity="0.1" />
                        )}
                        <rect
                          x={x0 + step * 0.18}
                          y={112 - hSun}
                          width={bw}
                          height={hSun}
                          rx="3"
                          fill="#D96B27"
                          opacity={op}
                        />
                        <rect
                          x={x0 + step * 0.18 + bw + 2}
                          y={112 - hSet}
                          width={bw}
                          height={hSet}
                          rx="3"
                          fill="#0284C7"
                          opacity={op}
                        />
                        <text
                          x={x0 + step * 0.45}
                          y="128"
                          textAnchor="middle"
                          fontSize="11"
                          fill="#5F6B64"
                          fontFamily="monospace"
                        >
                          {formatDateShort(d.date)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Chart 2: Summit Temperature Dual Polyline */}
              <div className="border-t border-stone-border/70 pt-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-forest-dark">Nhiệt độ tại đỉnh (°C)</span>
                  <div className="flex gap-3 text-xs text-sage">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-ember" /> Cao nhất
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Thấp nhất
                    </span>
                  </div>
                </div>
                <svg viewBox="0 0 720 140" className="h-auto w-full">
                  {[minChartTemp, Math.round((minChartTemp + maxChartTemp) / 2), maxChartTemp].map((v) => {
                    const y = 112 - ((v - minChartTemp) / tempSpan) * 92;
                    return (
                      <g key={v}>
                        <line x1="28" y1={y} x2="712" y2={y} stroke="#E2DDD2" strokeDasharray="3 3" />
                        <text x="2" y={y + 3} fontSize="11" fill="#5F6B64" fontFamily="monospace">
                          {v}°
                        </text>
                      </g>
                    );
                  })}
                  {(() => {
                    const step = 676 / horizonDays.length;
                    const maxPts = horizonDays
                      .map((d, i) => {
                        const x = 32 + i * step + step * 0.45;
                        const y = 112 - ((d.tempMax - minChartTemp) / tempSpan) * 92;
                        return `${x},${y}`;
                      })
                      .join(" ");
                    const minPts = horizonDays
                      .map((d, i) => {
                        const x = 32 + i * step + step * 0.45;
                        const y = 112 - ((d.tempMin - minChartTemp) / tempSpan) * 92;
                        return `${x},${y}`;
                      })
                      .join(" ");
                    return (
                      <>
                        <polyline fill="none" stroke="#D96B27" strokeWidth="2.5" points={maxPts} />
                        <polyline fill="none" stroke="#0284C7" strokeWidth="2.5" points={minPts} />
                        {horizonDays.map((d, i) => {
                          const x = 32 + i * step + step * 0.45;
                          const yMax = 112 - ((d.tempMax - minChartTemp) / tempSpan) * 92;
                          const yMin = 112 - ((d.tempMin - minChartTemp) / tempSpan) * 92;
                          const isSel = d.date === activeDay.date;
                          return (
                            <g key={d.date}>
                              <circle
                                cx={x}
                                cy={yMax}
                                r={isSel ? 5 : 3}
                                fill="#D96B27"
                                stroke="#fff"
                                strokeWidth="1.5"
                              />
                              <circle
                                cx={x}
                                cy={yMin}
                                r={isSel ? 5 : 3}
                                fill="#0284C7"
                                stroke="#fff"
                                strokeWidth="1.5"
                              />
                              <text
                                x={x}
                                y="128"
                                textAnchor="middle"
                                fontSize="11"
                                fill="#5F6B64"
                                fontFamily="monospace"
                              >
                                {formatDateShort(d.date)}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              </div>

              {/* Chart 3: Daily Rainfall (mm) */}
              <div className="border-t border-stone-border/70 pt-4">
                <span className="mb-2 block text-sm font-semibold text-forest-dark">
                  Lượng mưa trong ngày (mm)
                </span>
                <svg viewBox="0 0 720 120" className="h-auto w-full">
                  {[0, Math.round(maxChartRain / 2), Math.round(maxChartRain)].map((v) => {
                    const y = 96 - (v / maxChartRain) * 80;
                    return (
                      <g key={v}>
                        <line x1="28" y1={y} x2="712" y2={y} stroke="#E2DDD2" strokeDasharray="3 3" />
                        <text x="2" y={y + 3} fontSize="11" fill="#5F6B64" fontFamily="monospace">
                          {v}
                        </text>
                      </g>
                    );
                  })}
                  {horizonDays.map((d, i) => {
                    const step = 676 / horizonDays.length;
                    const x = 32 + i * step + step * 0.25;
                    const h = (d.rainMm / maxChartRain) * 80;
                    return (
                      <g key={d.date}>
                        <rect
                          x={x}
                          y={96 - Math.max(2, h)}
                          width={Math.max(10, step * 0.45)}
                          height={Math.max(2, h)}
                          rx="3"
                          fill={d.rainMm > 0 ? "#0284C7" : "#E2DDD2"}
                        />
                        <text
                          x={x + Math.max(5, step * 0.22)}
                          y="112"
                          textAnchor="middle"
                          fontSize="11"
                          fill="#5F6B64"
                          fontFamily="monospace"
                        >
                          {formatDateShort(d.date)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* 7. Linked Tour + Methodology Box */}
            {linkedTours.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest-dark p-6 text-white">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                    Chốt lịch về rừng
                  </p>
                  <h4 className="mt-1 font-serif text-2xl font-bold">
                    Hành trình chinh phục {activeReport.peak.name}
                  </h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {linkedTours.map((t) => (
                    <Link
                      key={t.slug}
                      href={`/tours/${t.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-white hover:bg-ember-dark"
                    >
                      <Mountain className="h-4 w-4" />
                      Xem tour {t.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-stone-border bg-white p-6 text-[15px] leading-relaxed text-bark/85">
              <h4 className="flex items-center gap-2 font-serif text-lg font-bold text-forest-dark">
                <Info className="h-5 w-5 text-ember" />
                Con số biển mây và điểm đẹp được tính thế nào?
              </h4>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Nguồn dữ liệu:</strong> Lấy trực tiếp từ <strong>Open-Meteo</strong>{" "}
                  (mô hình ECMWF / GFS) và tự hiệu chỉnh nhiệt độ theo độ cao thực tế của đỉnh núi
                  (-0,65°C cho mỗi 100m chênh lệch).
                </li>
                <li>
                  <strong>Xác suất biển mây (tối đa 90%):</strong> Đánh giá độ dày tầng mây thấp
                  dưới đỉnh kết hợp độ quang thoáng tại độ cao đỉnh quanh khung giờ bình minh
                  (05h–08h) và hoàng hôn (16h–18h), có trừ điểm khi có mưa hoặc gió giật mạnh.
                </li>
                <li>
                  <strong>Thang điểm đẹp /10 (tối đa 9/10):</strong> Tổng hợp từ Biển mây (5 điểm),
                  Nắng đẹp (2,5 điểm) và Độ thuận lợi leo núi (2,5 điểm). Những ngày mưa to/gió
                  mạnh (<em>Không nên leo</em>) bị khóa trần ≤ 3/10; ngày mây mù che kín đỉnh cả
                  sáng lẫn chiều khóa trần ≤ 4/10.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
