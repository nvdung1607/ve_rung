import { NextRequest, NextResponse } from "next/server";
import { getWeatherPeaks } from "@/lib/data-store";
import { getCachedAllPeaksWeather } from "@/lib/weather-engine";

export async function GET(req: NextRequest) {
  try {
    const peaks = await getWeatherPeaks();
    const requestedSlug = req.nextUrl.searchParams.get("dinh");
    const { reports, cached } = await getCachedAllPeaksWeather(peaks);

    if (requestedSlug) {
      const report = reports.find((r) => r.peak.slug === requestedSlug) || reports[0];
      return NextResponse.json({ report, cached });
    }

    return NextResponse.json({ reports, cached });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Weather fetch failed" },
      { status: 502 }
    );
  }
}
