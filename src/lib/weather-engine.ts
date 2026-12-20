import type { WeatherPeak } from "@/types";

export interface HourlyPoint {
  hour: string;
  hourNum: number;
  temp: number;
  cloudLow: number;
  cloudMid: number;
  cloudHigh: number;
  cloudSea: number;
  rainProb: number;
  rainMm: number;
  windGust: number;
  humidity: number;
}

export type SuitabilityLevel = "good" | "fair" | "poor";
export type ConfidenceLevel = "high" | "medium" | "low";

export interface DailyForecast {
  date: string;
  dayName: string;
  dayIndex: number;
  tempMin: number;
  tempMax: number;
  sunriseCloudSea: number;
  sunsetCloudSea: number;
  sunriseCloudLabel: string;
  sunsetCloudLabel: string;
  sunriseCloudsBelow: number;
  sunriseCloudsAtPeak: number;
  sunriseClearSun: number;
  sunsetCloudsBelow: number;
  sunsetCloudsAtPeak: number;
  sunsetClearSun: number;
  cloudsBelowPeak: number;
  cloudsAtPeak: number;
  clearSunPercent: number;
  rainMm: number;
  rainProb: number;
  peakRainHour: number;
  peakCloudHour: number;
  peakCloudPercent: number;
  windGustMax: number;
  humidityAvg: number;
  beautyScore: number;
  verdict: string;
  skyCondition: string;
  shortTag: string;
  suitability: SuitabilityLevel;
  suitabilityLabel: string;
  confidence: ConfidenceLevel;
  confidenceLabel: string;
  advice: string;
  sunrise: string;
  sunset: string;
  hourly: HourlyPoint[];
}

export interface PeakWeatherReport {
  peak: WeatherPeak;
  updatedAt: string;
  days: DailyForecast[];
  bestDay: DailyForecast;
  bestCloudDay: {
    day: DailyForecast;
    session: "bình minh" | "hoàng hôn";
    percent: number;
  };
  goodDaysCount10: number;
}

interface OpenMeteoResponse {
  elevation?: number;
  hourly: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    cloud_cover: number[];
    cloud_cover_low: number[];
    cloud_cover_mid: number[];
    cloud_cover_high: number[];
    wind_gusts_10m: number[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_gusts_10m_max: number[];
    sunrise: string[];
    sunset: string[];
  };
}

function avg(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Cloud-sea probability (capped at 90% — never claims 100% certainty):
 * High low-level cloud layer (below summit) + clear summit air (low mid-cloud)
 * with penalties for precipitation and strong wind gusts.
 */
function calcCloudSeaScore(
  cloudLow: number,
  cloudMid: number,
  rainMm: number,
  windGust: number,
  isSunset = false
): number {
  const lowComponent = clamp((cloudLow / 82) * 60, 0, 60);
  const summitClearComponent = clamp(((100 - cloudMid) / 100) * 34, 0, 34);
  const rainPenalty = rainMm > 0.2 ? Math.min(50, rainMm * 20) : 0;
  const windPenalty = windGust > 38 ? Math.min(24, (windGust - 38) * 0.85) : 0;
  const sunsetFactor = isSunset ? 0.92 : 1.0;
  const raw = (lowComponent + summitClearComponent - rainPenalty - windPenalty) * sunsetFactor;
  return Math.round(clamp(raw, 5, 90));
}

function getCloudSeaLabel(pct: number): string {
  if (pct >= 65) return "Biển mây cao";
  if (pct >= 45) return "Biển mây khá";
  if (pct >= 25) return "Biển mây trung bình";
  return "Biển mây thấp";
}

function getVerdict(score: number): string {
  if (score >= 7.5) return "Rất hứa hẹn";
  if (score >= 6.0) return "Đẹp";
  if (score >= 4.5) return "Khá";
  if (score >= 3.0) return "Bình thường";
  return "Kém";
}

function getDayNameVi(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  const days = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  return days[date.getDay()];
}

function getSkyCondition(rainMm: number, cloudsAtPeak: number, clearSun: number): string {
  if (rainMm >= 10) return "Mưa to";
  if (rainMm >= 2) return "Có mưa rào";
  if (rainMm >= 0.3) return "Mưa phùn nhẹ";
  if (cloudsAtPeak >= 70) return "Sương mù dày";
  if (clearSun >= 70) return "Trời quang nắng đẹp";
  if (cloudsAtPeak >= 35) return "Nhiều mây";
  return "Ít mây thoáng đãng";
}

function getShortTag(
  rainMm: number,
  sunriseCloud: number,
  cloudsAtPeak: number,
  clearSun: number
): string {
  if (rainMm >= 10) return "Mưa to";
  if (rainMm >= 1.5) return "Có mưa";
  if (sunriseCloud >= 65) return "Biển mây";
  if (cloudsAtPeak >= 65) return "Mây mù";
  if (sunriseCloud >= 45) return "Có thể có mây";
  if (clearSun >= 70) return "Nắng đẹp";
  return "Ít mây";
}

function buildAdvice(
  sunriseCloud: number,
  sunsetCloud: number,
  rainMm: number,
  windGust: number,
  tempMin: number
): string {
  if (rainMm >= 8) {
    return "Có mưa đáng kể trong ngày, đường rừng trơn trượt — nên mang áo mưa bộ, bọc balo và giày bám tốt.";
  }
  if (sunriseCloud >= 65 && sunsetCloud >= 55) {
    return "Tầng mây dưới chân có thể giữ được cả ngày: có khả năng gặp biển mây cả lúc bình minh lẫn hoàng hôn.";
  }
  if (sunriseCloud >= 65) {
    return "Điều kiện săn mây bình minh rất thuận lợi (05h30–07h30), đỉnh quang thoáng, nên xuất phát sớm từ lán.";
  }
  if (rainMm >= 1) {
    return "Có mưa rải rác nhẹ, nên chuẩn bị áo khoác chống thấm và găng tay giữ ấm khi lên cao.";
  }
  if (windGust >= 42) {
    return `Gió giật trên sống núi khá mạnh (${Math.round(windGust)} km/h), nên mang áo chắn gió và kính bảo hộ.`;
  }
  if (tempMin <= 6) {
    return `Đêm và sáng sớm rét sâu (~${Math.round(tempMin)}°C), cần chuẩn bị áo phao giữ nhiệt và mũ len.`;
  }
  return "Thời tiết tương đối ổn định, tầm nhìn thoáng, thuận lợi cho hành trình leo núi.";
}

function parseOpenMeteoForPeak(peak: WeatherPeak, data: OpenMeteoResponse): PeakWeatherReport {
  const gridElevation = data.elevation ?? peak.elevationM;
  const elevDiffM = Math.max(0, peak.elevationM - gridElevation);
  const tempOffset = -((elevDiffM / 100) * 0.65);

  const days: DailyForecast[] = data.daily.time.map((date, dayIdx) => {
    const startIdx = dayIdx * 24;
    const hourly: HourlyPoint[] = [];

    for (let h = 0; h < 24; h++) {
      const idx = startIdx + h;
      if (idx >= data.hourly.time.length) break;
      const cloudLow = Math.round(data.hourly.cloud_cover_low[idx] ?? 0);
      const cloudMid = Math.round(data.hourly.cloud_cover_mid[idx] ?? 0);
      const cloudHigh = Math.round(data.hourly.cloud_cover_high[idx] ?? 0);
      const rainMm = Math.round((data.hourly.precipitation[idx] ?? 0) * 10) / 10;
      const windGust = Math.round(data.hourly.wind_gusts_10m[idx] ?? 0);
      const cloudSea = calcCloudSeaScore(cloudLow, cloudMid, rainMm, windGust, h >= 15);

      hourly.push({
        hour: `${String(h).padStart(2, "0")}:00`,
        hourNum: h,
        temp: Math.round((data.hourly.temperature_2m[idx] + tempOffset) * 10) / 10,
        cloudLow,
        cloudMid,
        cloudHigh,
        cloudSea,
        rainProb: Math.round(data.hourly.precipitation_probability[idx] ?? 0),
        rainMm,
        windGust,
        humidity: Math.round(data.hourly.relative_humidity_2m[idx] ?? 0),
      });
    }

    const sunriseHours = hourly.slice(5, 8);
    const sunsetHours = hourly.slice(16, 19);
    const daytimeHours = hourly.slice(6, 18);

    const sunriseCloudsBelow = Math.round(avg(sunriseHours.map((x) => x.cloudLow)));
    const sunriseCloudsAtPeak = Math.round(avg(sunriseHours.map((x) => x.cloudMid)));
    const sunriseClearSun = Math.round(
      clamp(100 - avg(sunriseHours.map((x) => x.cloudMid * 0.65 + x.cloudHigh * 0.35)), 5, 95)
    );
    const sunriseCloudSea = calcCloudSeaScore(
      sunriseCloudsBelow,
      sunriseCloudsAtPeak,
      avg(sunriseHours.map((x) => x.rainMm)),
      avg(sunriseHours.map((x) => x.windGust)),
      false
    );

    const sunsetCloudsBelow = Math.round(avg(sunsetHours.map((x) => x.cloudLow)));
    const sunsetCloudsAtPeak = Math.round(avg(sunsetHours.map((x) => x.cloudMid)));
    const sunsetClearSun = Math.round(
      clamp(100 - avg(sunsetHours.map((x) => x.cloudMid * 0.65 + x.cloudHigh * 0.35)), 5, 95)
    );
    const sunsetCloudSea = calcCloudSeaScore(
      sunsetCloudsBelow,
      sunsetCloudsAtPeak,
      avg(sunsetHours.map((x) => x.rainMm)),
      avg(sunsetHours.map((x) => x.windGust)),
      true
    );

    const cloudsBelowPeak = Math.round(avg(daytimeHours.map((x) => x.cloudLow)));
    const cloudsAtPeak = Math.round(avg(daytimeHours.map((x) => x.cloudMid)));
    const clearSunPercent = Math.round(
      clamp(100 - avg(daytimeHours.map((x) => (x.cloudMid + x.cloudHigh) / 2)), 5, 95)
    );

    const tempMin = Math.round((data.daily.temperature_2m_min[dayIdx] + tempOffset) * 10) / 10;
    const tempMax = Math.round((data.daily.temperature_2m_max[dayIdx] + tempOffset) * 10) / 10;
    const rainMm = Math.round((data.daily.precipitation_sum[dayIdx] ?? 0) * 10) / 10;
    const rainProb = Math.round(data.daily.precipitation_probability_max[dayIdx] ?? 0);
    const windGustMax = Math.round(data.daily.wind_gusts_10m_max[dayIdx] ?? 0);
    const humidityAvg = Math.round(avg(hourly.map((x) => x.humidity)));

    let peakRainHour = 0;
    let maxRainH = -1;
    let peakCloudHour = 6;
    let peakCloudPercent = 0;
    for (const h of hourly) {
      if (h.rainMm > maxRainH) {
        maxRainH = h.rainMm;
        peakRainHour = h.hourNum;
      }
      if (h.cloudSea > peakCloudPercent) {
        peakCloudPercent = h.cloudSea;
        peakCloudHour = h.hourNum;
      }
    }

    // Climbing suitability
    let suitability: SuitabilityLevel = "good";
    let suitabilityLabel = "Thuận lợi";
    if (rainMm >= 12 || windGustMax >= 55) {
      suitability = "poor";
      suitabilityLabel = "Không nên leo";
    } else if (rainMm >= 3 || windGustMax >= 42 || cloudsAtPeak >= 75) {
      suitability = "fair";
      suitabilityLabel = "Cần cân nhắc";
    }

    // Forecast confidence by lead days
    const confidence: ConfidenceLevel =
      dayIdx <= 2 ? "high" : dayIdx <= 6 ? "medium" : "low";
    const confidenceLabel =
      confidence === "high"
        ? "Khá tin cậy"
        : confidence === "medium"
        ? "Tham khảo"
        : "Chỉ là xu hướng";

    // Beauty score (max 9.0/10): 5.0 cloud-sea + 2.5 clear sun + 2.5 climbing suitability
    const cloudPts = (Math.max(sunriseCloudSea, sunsetCloudSea) / 90) * 5.0;
    const sunPts = (Math.max(sunriseClearSun, sunsetClearSun) / 100) * 2.5;
    const climbPts = suitability === "good" ? 2.5 : suitability === "fair" ? 1.4 : 0.4;
    let score = cloudPts + sunPts + climbPts;

    // Apply GLT-style realistic caps
    if (suitability === "poor") score = Math.min(score, 3.0);
    if (sunriseCloudsAtPeak >= 70 && sunsetCloudsAtPeak >= 70) score = Math.min(score, 4.0);
    const beautyScore = Math.round(clamp(score, 1.0, 9.0) * 10) / 10;

    return {
      date,
      dayName: getDayNameVi(date),
      dayIndex: dayIdx,
      tempMin,
      tempMax,
      sunriseCloudSea,
      sunsetCloudSea,
      sunriseCloudLabel: getCloudSeaLabel(sunriseCloudSea),
      sunsetCloudLabel: getCloudSeaLabel(sunsetCloudSea),
      sunriseCloudsBelow,
      sunriseCloudsAtPeak,
      sunriseClearSun,
      sunsetCloudsBelow,
      sunsetCloudsAtPeak,
      sunsetClearSun,
      cloudsBelowPeak,
      cloudsAtPeak,
      clearSunPercent,
      rainMm,
      rainProb,
      peakRainHour,
      peakCloudHour,
      peakCloudPercent,
      windGustMax,
      humidityAvg,
      beautyScore,
      verdict: getVerdict(beautyScore),
      skyCondition: getSkyCondition(rainMm, cloudsAtPeak, clearSunPercent),
      shortTag: getShortTag(rainMm, sunriseCloudSea, cloudsAtPeak, clearSunPercent),
      suitability,
      suitabilityLabel,
      confidence,
      confidenceLabel,
      advice: buildAdvice(sunriseCloudSea, sunsetCloudSea, rainMm, windGustMax, tempMin),
      sunrise: (data.daily.sunrise[dayIdx] || "").slice(11, 16) || "06:10",
      sunset: (data.daily.sunset[dayIdx] || "").slice(11, 16) || "17:35",
      hourly,
    };
  });

  const next10 = days.slice(0, 10);
  const bestDay = next10.reduce((best, curr) =>
    curr.beautyScore > best.beautyScore ? curr : best
  );

  let bestCloudDay: PeakWeatherReport["bestCloudDay"] = {
    day: next10[0],
    session: "bình minh",
    percent: next10[0].sunriseCloudSea,
  };
  for (const d of next10) {
    if (d.sunriseCloudSea > bestCloudDay.percent) {
      bestCloudDay = { day: d, session: "bình minh", percent: d.sunriseCloudSea };
    }
    if (d.sunsetCloudSea > bestCloudDay.percent) {
      bestCloudDay = { day: d, session: "hoàng hôn", percent: d.sunsetCloudSea };
    }
  }

  const goodDaysCount10 = next10.filter((d) => d.suitability === "good").length;

  return {
    peak,
    updatedAt: new Date().toISOString(),
    days,
    bestDay,
    bestCloudDay,
    goodDaysCount10,
  };
}

export async function fetchAllPeaksWeatherBatch(
  peaks: WeatherPeak[]
): Promise<PeakWeatherReport[]> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", peaks.map((p) => p.lat).join(","));
  url.searchParams.set("longitude", peaks.map((p) => p.lon).join(","));
  url.searchParams.set(
    "hourly",
    "temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_gusts_10m"
  );
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset"
  );
  url.searchParams.set("timezone", "Asia/Bangkok");
  url.searchParams.set("forecast_days", "16");

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }

  const raw = await res.json();
  const list: OpenMeteoResponse[] = Array.isArray(raw) ? raw : [raw];

  return peaks.map((peak, idx) => parseOpenMeteoForPeak(peak, list[idx] || list[0]));
}

const CACHE_TTL_MS = 30 * 60 * 1000;
let weatherMemoryCache: { expiresAt: number; reports: PeakWeatherReport[] } | null = null;

export async function getCachedAllPeaksWeather(
  peaks: WeatherPeak[]
): Promise<{ reports: PeakWeatherReport[]; cached: boolean }> {
  if (weatherMemoryCache && weatherMemoryCache.expiresAt > Date.now()) {
    return { reports: weatherMemoryCache.reports, cached: true };
  }
  const reports = await fetchAllPeaksWeatherBatch(peaks);
  weatherMemoryCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    reports,
  };
  return { reports, cached: false };
}
