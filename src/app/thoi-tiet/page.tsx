import { Suspense } from "react";
import { getTours, getWeatherPeaks } from "@/lib/data-store";
import { getCachedAllPeaksWeather, type PeakWeatherReport } from "@/lib/weather-engine";
import { WeatherDashboard } from "@/components/weather/WeatherDashboard";

export const dynamic = "force-dynamic";

export default async function WeatherPage() {
  const [tours, peaks] = await Promise.all([getTours(), getWeatherPeaks()]);

  let initialReports: PeakWeatherReport[] = [];
  try {
    const res = await getCachedAllPeaksWeather(peaks);
    initialReports = res.reports;
  } catch {
    // Client will retry gracefully if SSR fetch fails
  }

  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-sage">
          Đang tải bảng dự báo thời tiết...
        </div>
      }
    >
      <WeatherDashboard tours={tours} initialReports={initialReports} />
    </Suspense>
  );
}
