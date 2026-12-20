"use client";

import { useEffect, useMemo, useState } from "react";
import { Mountain, RotateCcw } from "lucide-react";
import type { ElevationPoint } from "@/types";

export function ElevationSimulator({
  points,
  tourName,
}: {
  points: ElevationPoint[];
  tourName: string;
}) {
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    let frame = 0;
    const duration = 2600;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeInOutCubic
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setProgress(eased);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [runId]);

  const W = 720;
  const H = 250;
  const padX = 36;
  const padTop = 36;
  const padBottom = 38;

  const { coords, pathD, areaD, maxKm, minAlt, maxAlt } = useMemo(() => {
    const safePts = points.length >= 2 ? points : [
      { km: 0, altitudeM: 600, label: "Xuất phát" },
      { km: 10, altitudeM: 2000, label: tourName },
    ];
    const maxK = Math.max(...safePts.map((p) => p.km), 1);
    const minA = Math.min(...safePts.map((p) => p.altitudeM)) - 120;
    const maxA = Math.max(...safePts.map((p) => p.altitudeM)) + 160;

    const mapped = safePts.map((p) => {
      const x = padX + (p.km / maxK) * (W - padX * 2);
      const y = H - padBottom - ((p.altitudeM - minA) / (maxA - minA)) * (H - padTop - padBottom);
      return { ...p, x, y };
    });

    let d = `M ${mapped[0].x} ${mapped[0].y}`;
    for (let i = 1; i < mapped.length; i++) {
      const prev = mapped[i - 1];
      const curr = mapped[i];
      const cx = (prev.x + curr.x) / 2;
      d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    const last = mapped[mapped.length - 1];
    const first = mapped[0];
    const area = `${d} L ${last.x} ${H - padBottom} L ${first.x} ${H - padBottom} Z`;

    return { coords: mapped, pathD: d, areaD: area, maxKm: maxK, minAlt: minA, maxAlt: maxA };
  }, [points, tourName]);

  // Interpolate current runner position along segments
  const currentPos = useMemo(() => {
    if (coords.length < 2) return coords[0];
    const targetKm = progress * maxKm;
    for (let i = 1; i < coords.length; i++) {
      const a = coords[i - 1];
      const b = coords[i];
      if (targetKm <= b.km || i === coords.length - 1) {
        const span = Math.max(b.km - a.km, 0.001);
        const localT = Math.max(0, Math.min(1, (targetKm - a.km) / span));
        return {
          x: a.x + (b.x - a.x) * localT,
          y: a.y + (b.y - a.y) * localT,
          km: Number((a.km + (b.km - a.km) * localT).toFixed(1)),
          altitudeM: Math.round(a.altitudeM + (b.altitudeM - a.altitudeM) * localT),
          label: localT > 0.6 ? b.label || a.label : a.label,
        };
      }
    }
    return coords[coords.length - 1];
  }, [coords, progress, maxKm]);

  return (
    <div className="rounded-3xl border border-stone-border bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ember">
            Mô phỏng địa hình
          </p>
          <h3 className="mt-1 font-serif text-xl font-bold text-forest-dark">
            Biểu đồ độ cao cung đường {tourName}
          </h3>
        </div>
        <button
          onClick={() => setRunId((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-border bg-stone-bg px-4 py-1.5 text-xs font-semibold text-forest-dark transition-colors hover:border-ember hover:text-ember"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Chạy lại
        </button>
      </div>

      {/* Live readout */}
      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-stone-bg/80 px-4 py-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-forest-dark">
          <Mountain className="h-4 w-4 text-ember" />
          Độ cao: {currentPos?.altitudeM}m
        </span>
        <span className="font-mono text-sage">
          Mốc: {currentPos?.km} / {maxKm} km
        </span>
        {currentPos?.label && (
          <span className="rounded-full bg-moss/10 px-2.5 py-0.5 font-medium text-moss">
            {currentPos.label}
          </span>
        )}
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[520px]">
          <defs>
            <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#264234" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#264234" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {[0.25, 0.5, 0.75].map((ratio) => {
            const y = padTop + ratio * (H - padTop - padBottom);
            const alt = Math.round(maxAlt - ratio * (maxAlt - minAlt));
            return (
              <g key={ratio}>
                <line
                  x1={padX}
                  y1={y}
                  x2={W - padX}
                  y2={y}
                  stroke="#E2DDD2"
                  strokeDasharray="4 4"
                />
                <text x={4} y={y + 3} fontSize="10" fill="#5F6B64" fontFamily="monospace">
                  {alt}m
                </text>
              </g>
            );
          })}

          <path d={areaD} fill="url(#elevFill)" />
          <path d={pathD} fill="none" stroke="#264234" strokeWidth="3" strokeLinecap="round" />

          {/* Waypoints */}
          {coords.map((pt, i) => (
            <g key={i}>
              <circle cx={pt.x} cy={pt.y} r="4" fill="#F5F2EB" stroke="#264234" strokeWidth="2" />
              <text
                x={pt.x}
                y={H - 14}
                textAnchor="middle"
                fontSize="10"
                fill="#5F6B64"
                fontFamily="monospace"
              >
                {pt.km}km
              </text>
              {pt.label && (
                <text
                  x={pt.x}
                  y={pt.y - 11}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#1A1E1B"
                  fontWeight="600"
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}

          {/* Animated runner marker */}
          {currentPos && (
            <g>
              <line
                x1={currentPos.x}
                y1={currentPos.y}
                x2={currentPos.x}
                y2={H - padBottom}
                stroke="#D96B27"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
              <circle cx={currentPos.x} cy={currentPos.y} r="8" fill="#D96B27" opacity="0.25" />
              <circle
                cx={currentPos.x}
                cy={currentPos.y}
                r="5"
                fill="#D96B27"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
