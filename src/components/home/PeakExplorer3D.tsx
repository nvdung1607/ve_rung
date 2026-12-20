"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Focus,
  Mountain,
  MoveHorizontal,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Peak3D, Tour } from "@/types";
import { formatElevation, formatVnd } from "@/lib/utils";

type PeakShapeType =
  | "five-fingers"
  | "gentle-slope"
  | "three-peaks"
  | "sawtooth-ridge"
  | "buffalo-horn"
  | "dragon-spine"
  | "twin-hump"
  | "pyramid-apex"
  | "craggy-fortress"
  | "broad-massif"
  | "low-hill";

interface PeakGeoProfile {
  mapX: number;
  mapZ: number;
  shape: PeakShapeType;
  shapeLabel: string;
  angle: number;
  radiusX: number;
  radiusZ: number;
}

const MAX_REAL_ELEV_M = 3143;
const MAX_WORLD_HEIGHT = 4.75;

function elevToWorldY(elevationM: number): number {
  return (elevationM / MAX_REAL_ELEV_M) * MAX_WORLD_HEIGHT;
}

// 3-tier wide panoramic amphitheater: tallest in back, mid in center valleys, lower in front + Hàm Lợn far SE
const REAL_PEAK_PROFILES: Record<string, PeakGeoProfile> = {
  // BACK TIER (2.979m – 3.143m)
  Putaleng: {
    mapX: -9.4,
    mapZ: -4.1,
    shape: "broad-massif",
    shapeLabel: "Khối núi đồ sộ phủ rừng nguyên sinh (cao thứ 2 VN)",
    angle: -0.2,
    radiusX: 1.65,
    radiusZ: 1.45,
  },
  "Ky Quan San": {
    mapX: -4.8,
    mapZ: -4.5,
    shape: "dragon-spine",
    shapeLabel: "Sống lưng khủng long dài dốc gắt vươn cao",
    angle: 0.35,
    radiusX: 1.9,
    radiusZ: 1.05,
  },
  Fansipan: {
    mapX: -0.2,
    mapZ: -4.4,
    shape: "pyramid-apex",
    shapeLabel: "Chóp đá kim tự tháp 3 sống núi — Nóc nhà Đông Dương",
    angle: 0.15,
    radiusX: 1.75,
    radiusZ: 1.6,
  },
  "Tả Liên Sơn & Răng Cưa": {
    mapX: 4.5,
    mapZ: -4.2,
    shape: "sawtooth-ridge",
    shapeLabel: "Sống núi 5 mũi nhọn sắc như lưỡi răng cưa",
    angle: -0.18,
    radiusX: 1.9,
    radiusZ: 1.12,
  },
  "Tà Chì Nhù": {
    mapX: 9.0,
    mapZ: -3.7,
    shape: "dragon-spine",
    shapeLabel: "Sống núi cỏ trần dài vươn giữa đại dương mây",
    angle: -0.45,
    radiusX: 1.85,
    radiusZ: 1.15,
  },

  // MIDDLE TIER (2.858m – 2.965m, staggered cleanly in open valleys)
  "Nhìu Cồ San": {
    mapX: -10.4,
    mapZ: -0.3,
    shape: "buffalo-horn",
    shapeLabel: "Hai chóp đá cong vút hình Sừng Trâu",
    angle: 0.18,
    radiusX: 1.6,
    radiusZ: 1.15,
  },
  "Lùng Cúng": {
    mapX: -6.4,
    mapZ: -0.6,
    shape: "broad-massif",
    shapeLabel: "Thung lũng lòng chảo rộng & chỏm cỏ tròn",
    angle: 0.3,
    radiusX: 1.5,
    radiusZ: 1.35,
  },
  "Nam Kang Ho Tao": {
    mapX: -2.4,
    mapZ: -0.5,
    shape: "craggy-fortress",
    shapeLabel: "Khối đá vách dựng hiểm trở bậc nhất Tây Bắc",
    angle: -0.3,
    radiusX: 1.45,
    radiusZ: 1.3,
  },
  "Ngũ Chỉ Sơn": {
    mapX: 1.8,
    mapZ: -0.5,
    shape: "five-fingers",
    shapeLabel: "5 cột đá granite dựng đứng lô nhô như 5 ngón tay",
    angle: 0.08,
    radiusX: 2.05,
    radiusZ: 1.05,
  },
  "Lảo Thẩn": {
    mapX: 6.7,
    mapZ: -0.4,
    shape: "gentle-slope",
    shapeLabel: "Trườn dốc dài rất thoải, mái cỏ rộng mở cho người mới",
    angle: -0.08,
    radiusX: 2.45,
    radiusZ: 1.55,
  },
  "Phu Sa Phìn": {
    mapX: 10.9,
    mapZ: 0.1,
    shape: "dragon-spine",
    shapeLabel: "Sống lưng khủng long hẹp uốn lượn Tà Xùa",
    angle: -0.22,
    radiusX: 1.8,
    radiusZ: 0.95,
  },

  // FRONT TIER (462m – 2.756m, lower peaks in front + Hàm Lợn far SE)
  "Can - Chu": {
    mapX: -8.5,
    mapZ: 3.3,
    shape: "three-peaks",
    shapeLabel: "3 đỉnh tách biệt: Can – Chu – Miêu nối qua 2 yên ngựa",
    angle: 0.12,
    radiusX: 2.15,
    radiusZ: 1.15,
  },
  "Sa Mu - U Bò": {
    mapX: -3.8,
    mapZ: 3.4,
    shape: "twin-hump",
    shapeLabel: "2 khối u bò đôi phủ rừng rêu nguyên sinh",
    angle: 0.2,
    radiusX: 1.7,
    radiusZ: 1.15,
  },
  "Tây Côn Lĩnh": {
    mapX: 0.7,
    mapZ: 3.4,
    shape: "broad-massif",
    shapeLabel: "Nóc nhà Đông Bắc — khối núi cổ thụ rộng lớn",
    angle: 0.15,
    radiusX: 1.75,
    radiusZ: 1.45,
  },
  "Núi Muối": {
    mapX: 4.8,
    mapZ: 3.5,
    shape: "gentle-slope",
    shapeLabel: "Vai núi thoải rộng, thềm săn mây Bạch Mộc",
    angle: 0.1,
    radiusX: 1.65,
    radiusZ: 1.2,
  },
  "Hàm Lợn": {
    mapX: 12.2,
    mapZ: 4.6,
    shape: "low-hill",
    shapeLabel: "Đồi núi thấp thoải Sóc Sơn (462m) — tách xa dãy Tây Bắc",
    angle: 0.0,
    radiusX: 1.15,
    radiusZ: 1.0,
  },
};

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Face3D {
  verts: [Vec3, Vec3, Vec3] | [Vec3, Vec3, Vec3, Vec3];
  nx: number;
  ny: number;
  nz: number;
  avgY: number;
  peakIndex: number;
  isRockCliff?: boolean;
}

interface PeakNode {
  peak: Peak3D;
  index: number;
  x: number;
  z: number;
  exactHeight: number;
  profile: PeakGeoProfile;
}

interface PeakHitTarget {
  index: number;
  pinX: number;
  pinY: number;
  baseX: number;
  baseY: number;
  hitRadius: number;
  labelBox?: { x1: number; y1: number; x2: number; y2: number };
}

function makeFace(
  verts: [Vec3, Vec3, Vec3] | [Vec3, Vec3, Vec3, Vec3],
  peakIndex: number,
  isRockCliff = false
): Face3D {
  const v0 = verts[0];
  const v1 = verts[1];
  const v2 = verts[2];
  const ux = v1.x - v0.x;
  const uy = v1.y - v0.y;
  const uz = v1.z - v0.z;
  const vx = v2.x - v0.x;
  const vy = v2.y - v0.y;
  const vz = v2.z - v0.z;
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
  }
  const len = Math.hypot(nx, ny, nz) || 1;
  const avgY = verts.reduce((s, v) => s + v.y, 0) / verts.length;
  return { verts, nx: nx / len, ny: ny / len, nz: nz / len, avgY, peakIndex, isRockCliff };
}

function buildRockFingerPillar(
  cx: number,
  cz: number,
  baseY: number,
  topY: number,
  rx: number,
  rz: number,
  peakIndex: number,
  seed: number
): Face3D[] {
  const faces: Face3D[] = [];
  const sides = 9;
  const rings = 4;

  const ringPts: Vec3[][] = [];
  for (let r = 0; r <= rings; r++) {
    const widthScale =
      r === 0 ? 1.35 : r === 1 ? 1.02 : r === 2 ? 0.92 : r === 3 ? 0.6 : 0.0;
    const y =
      baseY +
      (topY - baseY) * (r === 0 ? 0 : r === 1 ? 0.34 : r === 2 ? 0.74 : r === 3 ? 0.94 : 1.0);
    const pts: Vec3[] = [];
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + seed;
      const crag = 1 + 0.14 * Math.sin(s * 3 + seed * 5);
      pts.push({
        x: cx + Math.cos(ang) * rx * widthScale * crag,
        y,
        z: cz + Math.sin(ang) * rz * widthScale * crag,
      });
    }
    ringPts.push(pts);
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      if (r === rings - 1) {
        faces.push(makeFace([ringPts[r][s], ringPts[r][sn], ringPts[r + 1][0]], peakIndex, true));
      } else {
        faces.push(
          makeFace(
            [ringPts[r][s], ringPts[r][sn], ringPts[r + 1][sn], ringPts[r + 1][s]],
            peakIndex,
            r >= 1
          )
        );
      }
    }
  }
  return faces;
}

function buildPeakMesh(node: PeakNode): Face3D[] {
  const { shape, angle, radiusX, radiusZ } = node.profile;
  const H = node.exactHeight;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const toWorld = (lx: number, y: number, lz: number): Vec3 => ({
    x: node.x + lx * cosA - lz * sinA,
    y,
    z: node.z + lx * sinA + lz * cosA,
  });

  if (shape === "five-fingers") {
    const faces: Face3D[] = [];
    const nx = 18;
    const nz = 12;
    const baseVerts: Vec3[][] = [];
    for (let iz = 0; iz <= nz; iz++) {
      const row: Vec3[] = [];
      const vz = (iz / nz - 0.5) * 2 * radiusZ * 1.15;
      for (let ix = 0; ix <= nx; ix++) {
        const vx = (ix / nx - 0.5) * 2 * radiusX * 1.15;
        const d = Math.hypot(vx / (radiusX * 1.15), vz / (radiusZ * 1.15));
        const y = d >= 1 ? 0 : H * 0.42 * Math.pow(Math.cos(d * (Math.PI / 2)), 1.35);
        row.push(toWorld(vx, y, vz));
      }
      baseVerts.push(row);
    }
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const p00 = baseVerts[iz][ix];
        const p10 = baseVerts[iz][ix + 1];
        const p11 = baseVerts[iz + 1][ix + 1];
        const p01 = baseVerts[iz + 1][ix];
        if (p00.y + p10.y + p11.y + p01.y > 0.02) {
          faces.push(makeFace([p00, p10, p11, p01], node.index, false));
        }
      }
    }

    const fingers = [
      { lx: -1.38, lz: 0.12, h: 0.72, rx: 0.25, rz: 0.25, seed: 0.2 },
      { lx: -0.71, lz: -0.06, h: 0.89, rx: 0.26, rz: 0.26, seed: 0.8 },
      { lx: 0.0, lz: 0.0, h: 1.0, rx: 0.28, rz: 0.28, seed: 1.4 },
      { lx: 0.69, lz: 0.05, h: 0.87, rx: 0.26, rz: 0.25, seed: 2.1 },
      { lx: 1.34, lz: -0.1, h: 0.7, rx: 0.24, rz: 0.24, seed: 2.9 },
    ];
    for (const f of fingers) {
      const wp = toWorld(f.lx, 0, f.lz);
      faces.push(
        ...buildRockFingerPillar(wp.x, wp.z, H * 0.25, H * f.h, f.rx, f.rz, node.index, f.seed)
      );
    }
    return faces;
  }

  const nx = 22;
  const nz = 16;
  const verts: Vec3[][] = [];

  for (let iz = 0; iz <= nz; iz++) {
    const row: Vec3[] = [];
    const tz = (iz / nz - 0.5) * 2;
    const lz = tz * radiusZ;
    for (let ix = 0; ix <= nx; ix++) {
      const tx = (ix / nx - 0.5) * 2;
      const lx = tx * radiusX;
      const rNorm = Math.hypot(tx, tz);
      const edgeFade = rNorm >= 1 ? 0 : Math.pow(Math.cos(rNorm * (Math.PI / 2)), 0.85);

      let yNorm = 0;

      if (shape === "gentle-slope") {
        const sx = (tx - 0.22) * (tx < 0.22 ? 0.82 : 1.35);
        const sz = tz * 1.05;
        const d = Math.hypot(sx, sz);
        yNorm = d >= 1.15 ? 0 : Math.pow(Math.cos((d / 1.15) * (Math.PI / 2)), 1.32);
      } else if (shape === "three-peaks") {
        const pCan = 0.86 * Math.exp(-((tx + 0.62) ** 2 / 0.048 + (tz - 0.08) ** 2 / 0.14));
        const pChu = 1.0 * Math.exp(-((tx - 0.02) ** 2 / 0.052 + (tz + 0.05) ** 2 / 0.14));
        const pMieu = 0.82 * Math.exp(-((tx - 0.62) ** 2 / 0.048 + (tz - 0.1) ** 2 / 0.14));
        const saddle = 0.34 * Math.exp(-(tx * tx) / 0.55 - (tz * tz) / 0.22);
        yNorm = Math.max(pCan, pChu, pMieu, saddle);
      } else if (shape === "sawtooth-ridge") {
        const teeth = [
          { x: -0.68, h: 0.66 },
          { x: -0.34, h: 0.84 },
          { x: 0.0, h: 1.0 },
          { x: 0.36, h: 0.82 },
          { x: 0.68, h: 0.62 },
        ];
        for (const t of teeth) {
          const d = Math.hypot((tx - t.x) / 0.16, tz / 0.34);
          yNorm = Math.max(yNorm, t.h * Math.exp(-Math.pow(d, 1.35) * 1.4));
        }
        const base = 0.42 * Math.exp(-(tx * tx) / 0.55 - (tz * tz) / 0.32);
        yNorm = Math.max(yNorm, base);
      } else if (shape === "buffalo-horn") {
        const h1 = 1.0 * Math.exp(-((tx + 0.36) ** 2 / 0.065 + (tz - 0.06) ** 2 / 0.14));
        const h2 = 0.9 * Math.exp(-((tx - 0.38) ** 2 / 0.068 + (tz + 0.06) ** 2 / 0.14));
        const saddle = 0.42 * Math.exp(-(tx * tx) / 0.38 - (tz * tz) / 0.24);
        yNorm = Math.max(h1, h2, saddle);
      } else if (shape === "dragon-spine") {
        const curveZ = tz - Math.sin(tx * 2.6) * 0.18;
        const along = Math.exp(-(tx * tx) / 0.48);
        const across = Math.exp(-Math.pow(Math.abs(curveZ) / 0.28, 1.3));
        const summit = Math.exp(-((tx * tx) / 0.09 + (curveZ * curveZ) / 0.09));
        yNorm = Math.min(1, along * across * 0.85 + summit * 0.15);
      } else if (shape === "twin-hump") {
        const u1 = 1.0 * Math.exp(-((tx + 0.36) ** 2 / 0.11 + tz * tz / 0.22));
        const u2 = 0.84 * Math.exp(-((tx - 0.42) ** 2 / 0.12 + (tz - 0.08) ** 2 / 0.22));
        const mid = 0.5 * Math.exp(-(tx * tx) / 0.42 - (tz * tz) / 0.25);
        yNorm = Math.max(u1, u2, mid);
      } else if (shape === "pyramid-apex") {
        const theta = Math.atan2(tz, tx);
        const ridges = 1 + 0.2 * Math.cos(theta * 3 + 0.4);
        const r = Math.hypot(tx, tz) / ridges;
        yNorm = Math.exp(-Math.pow(r, 1.18) * 2.15);
      } else if (shape === "craggy-fortress") {
        const theta = Math.atan2(tz, tx);
        const spurs = 1 + 0.25 * Math.sin(theta * 5) + 0.12 * Math.cos(theta * 7);
        const r = Math.hypot(tx, tz) / spurs;
        yNorm = Math.exp(-Math.pow(r, 1.25) * 2.2);
      } else if (shape === "low-hill") {
        yNorm = rNorm >= 1 ? 0 : Math.pow(Math.cos(rNorm * (Math.PI / 2)), 1.6);
      } else {
        const theta = Math.atan2(tz, tx);
        const spurs = 1 + 0.12 * Math.cos(theta * 4);
        const r = Math.hypot(tx, tz) / spurs;
        yNorm = Math.exp(-Math.pow(r, 1.55) * 1.9);
      }

      const y = Math.max(0, Math.min(1, yNorm)) * edgeFade * H;
      row.push(toWorld(lx, y, lz));
    }
    verts.push(row);
  }

  const faces: Face3D[] = [];
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const p00 = verts[iz][ix];
      const p10 = verts[iz][ix + 1];
      const p11 = verts[iz + 1][ix + 1];
      const p01 = verts[iz + 1][ix];
      if (p00.y + p10.y + p11.y + p01.y > 0.015) {
        faces.push(makeFace([p00, p10, p11, p01], node.index, false));
      }
    }
  }
  return faces;
}

export function PeakExplorer3D({
  peaks,
  tours,
}: {
  peaks: Peak3D[];
  tours: Tour[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const defaultIdx = Math.max(
    0,
    peaks.findIndex((p) => p.name === "Ngũ Chỉ Sơn")
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(defaultIdx);
  const [cardOpen, setCardOpen] = useState<boolean>(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1.02);
  const [focusMode, setFocusMode] = useState<boolean>(false);

  const camRef = useRef({
    yaw: 0.06,
    targetYaw: 0.06,
    pitch: 0.48,
    targetPitch: 0.48,
    zoom: 1.02,
    targetZoom: 1.02,
    panX: 0.5,
    targetPanX: 0.5,
    panZ: 0,
    targetPanZ: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const hitTargetsRef = useRef<PeakHitTarget[]>([]);
  const selectedIdxRef = useRef(selectedIdx);
  const hoveredIdxRef = useRef(hoveredIdx);
  const autoRotateRef = useRef(autoRotate);
  const inViewRef = useRef(true);

  useEffect(() => {
    selectedIdxRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    hoveredIdxRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    camRef.current.targetZoom = zoom;
  }, [zoom]);

  const { peakNodes, allFaces } = useMemo(() => {
    const nodes: PeakNode[] = peaks.map((peak, i) => {
      const profile: PeakGeoProfile = REAL_PEAK_PROFILES[peak.name] || {
        mapX: ((i / Math.max(1, peaks.length - 1)) - 0.5) * 18,
        mapZ: 0,
        shape: "broad-massif",
        shapeLabel: "Dãy núi vùng cao",
        angle: 0,
        radiusX: 1.4,
        radiusZ: 1.2,
      };
      return {
        peak,
        index: i,
        x: profile.mapX,
        z: profile.mapZ,
        exactHeight: elevToWorldY(peak.elevationM),
        profile,
      };
    });

    const faces: Face3D[] = [];
    for (const node of nodes) {
      faces.push(...buildPeakMesh(node));
    }

    return { peakNodes: nodes, allFaces: faces };
  }, [peaks]);

  const selectAndFramePeak = (idx: number, closeup: boolean) => {
    setSelectedIdx(idx);
    setCardOpen(true);
    const node = peakNodes[idx];
    if (!node) return;
    setFocusMode(closeup);
    if (closeup) {
      // Offset pan slightly left so the peak sits beautifully beside the right floating info card
      camRef.current.targetPanX = node.x + 1.2;
      camRef.current.targetPanZ = node.z;
      camRef.current.targetPitch = node.profile.shape === "five-fingers" ? 0.28 : 0.36;
      camRef.current.targetYaw = 0.06;
      setZoom(2.1);
      setAutoRotate(false);
    } else {
      camRef.current.targetPanX = 0.5 + node.x * 0.14;
      camRef.current.targetPanZ = node.z * 0.1;
      camRef.current.targetPitch = 0.48;
      setZoom(1.02);
    }
  };

  /** Full-body + pin + label hit detection so clicking ANYWHERE on a mountain selects it! */
  const findPeakAtPoint = (cx: number, cy: number): number | null => {
    // 1. Check label pills first (exact hit)
    for (const t of hitTargetsRef.current) {
      if (
        t.labelBox &&
        cx >= t.labelBox.x1 &&
        cx <= t.labelBox.x2 &&
        cy >= t.labelBox.y1 &&
        cy <= t.labelBox.y2
      ) {
        return t.index;
      }
    }
    // 2. Check distance to summit pin OR mountain body center (midpoint between base & summit)
    let bestIdx: number | null = null;
    let bestScore = Infinity;
    for (const t of hitTargetsRef.current) {
      const midX = (t.pinX + t.baseX) * 0.5;
      const midY = (t.pinY + t.baseY) * 0.5;
      const dPin = Math.hypot(t.pinX - cx, t.pinY - cy);
      const dBody = Math.hypot(midX - cx, midY - cy);
      const dBase = Math.hypot(t.baseX - cx, t.baseY - cy);
      const d = Math.min(dPin, dBody, dBase * 1.15);
      if (d <= t.hitRadius && d < bestScore) {
        bestScore = d;
        bestIdx = t.index;
      }
    }
    return bestIdx;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        inViewRef.current = visible;
        if (visible && !rafId) rafId = requestAnimationFrame(render);
      },
      { rootMargin: "120px" }
    );
    observer.observe(canvas);

    const sunLen = Math.hypot(-0.55, 0.72, -0.42);
    const sunX = -0.55 / sunLen;
    const sunY = 0.72 / sunLen;
    const sunZ = -0.42 / sunLen;
    const contourStepY = elevToWorldY(500);

    const render = () => {
      if (!inViewRef.current) {
        rafId = 0;
        return;
      }
      time += 0.014;
      const cam = camRef.current;

      if (autoRotateRef.current && !cam.dragging) {
        cam.targetYaw += 0.002;
      }

      cam.yaw += (cam.targetYaw - cam.yaw) * 0.085;
      cam.pitch += (cam.targetPitch - cam.pitch) * 0.085;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.09;
      cam.panX += (cam.targetPanX - cam.panX) * 0.085;
      cam.panZ += (cam.targetPanZ - cam.panZ) * 0.085;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width;
      const H = rect.height;

      // Cinematic dawn-behind-the-mountains sky backdrop
      const skyGrad = ctx.createRadialGradient(W * 0.42, H * 0.22, 30, W * 0.48, H * 0.48, W * 0.78);
      skyGrad.addColorStop(0, "rgba(217, 107, 39, 0.20)");
      skyGrad.addColorStop(0.28, "#183326");
      skyGrad.addColorStop(0.62, "#0D1C14");
      skyGrad.addColorStop(1, "#070E0A");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);

      const fov = 620 * cam.zoom;
      const cameraZ = 24.5;

      const project = (wx: number, y: number, wz: number) => {
        const x = wx - cam.panX;
        const z = wz - cam.panZ;
        const rx = x * cosY - z * sinY;
        const rz = x * sinY + z * cosY;
        const ry = y * cosP + rz * sinP;
        const rz2 = -y * sinP + rz * cosP;
        const scale = fov / Math.max(3.5, cameraZ + rz2);
        return {
          sx: W * 0.46 + rx * scale,
          sy: H * 0.67 - ry * scale,
          depth: rz2,
          scale,
        };
      };

      // Architectural diorama base slab
      const minX = -12.8;
      const maxX = 14.2;
      const minZ = -6.2;
      const maxZ = 6.4;
      const slabDepth = -0.68;

      const cTop = [
        project(minX, 0, minZ),
        project(maxX, 0, minZ),
        project(maxX, 0, maxZ),
        project(minX, 0, maxZ),
      ];
      const cBot = [
        project(minX, slabDepth, minZ),
        project(maxX, slabDepth, minZ),
        project(maxX, slabDepth, maxZ),
        project(minX, slabDepth, maxZ),
      ];

      // Ambient base shadow
      ctx.beginPath();
      cBot.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy + 14) : ctx.lineTo(p.sx, p.sy + 14)));
      ctx.closePath();
      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      ctx.fill();

      for (let s = 0; s < 4; s++) {
        const n = (s + 1) % 4;
        ctx.beginPath();
        ctx.moveTo(cTop[s].sx, cTop[s].sy);
        ctx.lineTo(cTop[n].sx, cTop[n].sy);
        ctx.lineTo(cBot[n].sx, cBot[n].sy);
        ctx.lineTo(cBot[s].sx, cBot[s].sy);
        ctx.closePath();
        ctx.fillStyle = s % 2 === 0 ? "#122219" : "#0A140F";
        ctx.strokeStyle = "rgba(143, 163, 149, 0.16)";
        ctx.lineWidth = 0.75;
        ctx.fill();
        ctx.stroke();
      }

      ctx.beginPath();
      cTop.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.fillStyle = "#0D1C14";
      ctx.fill();

      // Subtle topographic coordinate grid
      ctx.strokeStyle = "rgba(143, 163, 149, 0.09)";
      ctx.lineWidth = 0.8;
      for (let gx = -12; gx <= 14; gx += 2) {
        const a = project(gx, 0.01, minZ);
        const b = project(gx, 0.01, maxZ);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
      for (let gz = -4; gz <= 4; gz += 2) {
        const a = project(minX, 0.01, gz);
        const b = project(maxX, 0.01, gz);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Dashed separator toward Hàm Lợn (Hà Nội)
      const sepA = project(9.5, 0.02, 2.0);
      const sepB = project(10.5, 0.02, 6.0);
      ctx.beginPath();
      ctx.moveTo(sepA.sx, sepA.sy);
      ctx.lineTo(sepB.sx, sepB.sy);
      ctx.strokeStyle = "rgba(217, 107, 39, 0.38)";
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);

      const deltaLbl = project(12.1, 0.05, 5.9);
      ctx.font = "600 10px var(--font-jetbrains), monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(245, 242, 235, 0.48)";
      ctx.fillText("SÓC SƠN · HÀ NỘI", deltaLbl.sx, deltaLbl.sy);

      const activeIdx = selectedIdxRef.current;
      const hovIdx = hoveredIdxRef.current;

      // Project & depth-sort all 16 sculpted peak meshes
      const projectedFaces = allFaces
        .map((f) => {
          const pts = f.verts.map((v) => project(v.x, v.y, v.z));
          const depth = pts.reduce((s, p) => s + p.depth, 0) / pts.length;
          return { f, pts, depth };
        })
        .sort((a, b) => b.depth - a.depth);

      for (const item of projectedFaces) {
        const { f, pts, depth } = item;
        const isSelected = f.peakIndex === activeIdx;
        const isHovered = f.peakIndex === hovIdx && !isSelected;
        const realElevM = (f.avgY / MAX_WORLD_HEIGHT) * MAX_REAL_ELEV_M;

        const diffuse = Math.max(0, f.nx * sunX + f.ny * sunY + f.nz * sunZ);
        const light = 0.28 + diffuse * 0.84;

        let baseR = 22;
        let baseG = 48;
        let baseB = 34;

        if (f.isRockCliff) {
          baseR = 136;
          baseG = 146;
          baseB = 142;
        } else if (realElevM >= 2850) {
          const t = Math.min(1, (realElevM - 2850) / 300);
          baseR = 132 + t * 66;
          baseG = 152 + t * 56;
          baseB = 136 + t * 54;
        } else if (realElevM >= 2100) {
          const t = (realElevM - 2100) / 750;
          baseR = 64 + t * 68;
          baseG = 108 + t * 44;
          baseB = 74 + t * 62;
        } else if (realElevM >= 1100) {
          const t = (realElevM - 1100) / 1000;
          baseR = 32 + t * 32;
          baseG = 66 + t * 42;
          baseB = 46 + t * 28;
        }

        if (isSelected) {
          const g = f.isRockCliff ? 0.56 : 0.5;
          baseR = baseR * (1 - g) + 236 * g;
          baseG = baseG * (1 - g) + 118 * g;
          baseB = baseB * (1 - g) + 44 * g;
        } else if (isHovered) {
          baseR = Math.min(255, baseR + 34);
          baseG = Math.min(255, baseG + 36);
          baseB = Math.min(255, baseB + 26);
        }

        const fog = Math.max(0, Math.min(0.24, (depth + 2) * 0.022));
        const rCol = Math.min(255, Math.round(baseR * light * (1 - fog) + 13 * fog));
        const gCol = Math.min(255, Math.round(baseG * light * (1 - fog) + 27 * fog));
        const bCol = Math.min(255, Math.round(baseB * light * (1 - fog) + 20 * fog));
        const fill = `rgb(${rCol}, ${gCol}, ${bCol})`;

        ctx.beginPath();
        ctx.moveTo(pts[0].sx, pts[0].sy);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].sx, pts[k].sy);
        ctx.closePath();

        ctx.fillStyle = fill;
        ctx.fill();

        const bandFrac = (f.avgY % contourStepY) / contourStepY;
        const isContour = !f.isRockCliff && bandFrac < 0.068 && realElevM > 350;
        if (isContour) {
          ctx.strokeStyle = isSelected
            ? "rgba(255, 228, 198, 0.45)"
            : "rgba(245, 242, 235, 0.18)";
          ctx.lineWidth = 0.7;
          ctx.stroke();
        } else if (f.isRockCliff) {
          ctx.strokeStyle = isSelected
            ? "rgba(255, 226, 188, 0.42)"
            : "rgba(220, 232, 226, 0.2)";
          ctx.lineWidth = 0.65;
          ctx.stroke();
        } else {
          ctx.strokeStyle = fill;
          ctx.lineWidth = 0.55;
          ctx.stroke();
        }
      }

      // Soft drifting cloud-sea mist ribbons around 1,300m valley level
      for (let m = 0; m < 6; m++) {
        const mx = Math.sin(time * 0.22 + m * 1.4) * 7.8;
        const mz = -3.0 + m * 1.25;
        const mp = project(mx, elevToWorldY(1150), mz);
        const mistR = 56 * cam.zoom;
        const mistGrad = ctx.createRadialGradient(mp.sx, mp.sy, 4, mp.sx, mp.sy, mistR);
        mistGrad.addColorStop(0, "rgba(245, 242, 235, 0.075)");
        mistGrad.addColorStop(1, "rgba(245, 242, 235, 0)");
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(mp.sx, mp.sy, mistR * 1.75, mistR * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Summit pins, hit targets & crisp non-overlapping labels
      const sortedPins = peakNodes
        .map((node) => {
          const ground = project(node.x, 0, node.z);
          const summit = project(node.x, node.exactHeight, node.z);
          const top = project(node.x, node.exactHeight + 0.5, node.z);
          return { node, ground, summit, top };
        })
        .sort((a, b) => b.summit.depth - a.summit.depth);

      const newTargets: PeakHitTarget[] = [];
      const drawnBoxes: { x1: number; y1: number; x2: number; y2: number }[] = [];

      for (const item of sortedPins) {
        const isSelected = item.node.index === activeIdx;
        const isHovered = item.node.index === hovIdx;

        ctx.beginPath();
        ctx.moveTo(item.summit.sx, item.summit.sy);
        ctx.lineTo(item.top.sx, item.top.sy);
        ctx.strokeStyle =
          isSelected || isHovered
            ? "rgba(255, 236, 214, 0.95)"
            : "rgba(245, 242, 235, 0.42)";
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.stroke();

        if (isSelected || isHovered) {
          const pulse = (isSelected ? 9 : 7) + Math.sin(time * 4) * 3;
          ctx.beginPath();
          ctx.arc(item.top.sx, item.top.sy, pulse, 0, Math.PI * 2);
          ctx.fillStyle = isSelected
            ? "rgba(217, 107, 39, 0.36)"
            : "rgba(255, 245, 234, 0.25)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(item.top.sx, item.top.sy, isSelected ? 5 : isHovered ? 4 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = isSelected || isHovered ? "#FFF5EA" : "#D96B27";
        ctx.fill();
        if (isSelected) {
          ctx.strokeStyle = "#D96B27";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        newTargets.push({
          index: item.node.index,
          pinX: item.top.sx,
          pinY: item.top.sy,
          baseX: item.ground.sx,
          baseY: item.ground.sy,
          hitRadius: Math.max(36, Math.min(68, item.node.profile.radiusX * item.summit.scale * 0.95)),
        });
      }

      // Draw selected & hovered labels on top, with smart collision avoidance for others
      const labelOrder = [...sortedPins].sort((a, b) => {
        const aPrio = a.node.index === activeIdx ? 2 : a.node.index === hovIdx ? 1 : 0;
        const bPrio = b.node.index === activeIdx ? 2 : b.node.index === hovIdx ? 1 : 0;
        if (aPrio !== bPrio) return bPrio - aPrio;
        return b.node.peak.elevationM - a.node.peak.elevationM;
      });

      for (const item of labelOrder) {
        const isSelected = item.node.index === activeIdx;
        const isHovered = item.node.index === hovIdx;
        const labelText =
          isSelected || isHovered
            ? `${item.node.peak.name} · ${item.node.peak.elevationM}m`
            : item.node.peak.name;

        ctx.font =
          isSelected || isHovered
            ? "600 12px var(--font-be-vietnam), sans-serif"
            : "500 11px var(--font-be-vietnam), sans-serif";
        ctx.textAlign = "center";

        const padX = isSelected || isHovered ? 10 : 7;
        const tw = ctx.measureText(labelText).width + padX * 2;
        const th = isSelected || isHovered ? 24 : 19;
        const lx = item.top.sx - tw / 2;
        const ly = item.top.sy - th - (isSelected ? 10 : 7);

        const box = { x1: lx - 4, y1: ly - 3, x2: lx + tw + 4, y2: ly + th + 3 };
        const overlaps = drawnBoxes.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
        );
        if (!isSelected && !isHovered && overlaps) continue;

        drawnBoxes.push(box);

        // Save clickable label box on target
        const target = newTargets.find((t) => t.index === item.node.index);
        if (target) target.labelBox = box;

        ctx.fillStyle = isSelected
          ? "rgba(17, 29, 23, 0.95)"
          : isHovered
          ? "rgba(26, 46, 35, 0.92)"
          : "rgba(17, 29, 23, 0.72)";
        ctx.beginPath();
        ctx.roundRect(lx, ly, tw, th, th / 2);
        ctx.fill();
        if (isSelected || isHovered) {
          ctx.strokeStyle = isSelected
            ? "rgba(217, 107, 39, 0.95)"
            : "rgba(245, 242, 235, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        ctx.fillStyle = isSelected || isHovered ? "#FFFFFF" : "rgba(245, 242, 235, 0.88)";
        ctx.fillText(labelText, item.top.sx, ly + (isSelected || isHovered ? 16 : 13));
      }

      hitTargetsRef.current = newTargets;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [peakNodes, allFaces]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    camRef.current.dragging = true;
    camRef.current.moved = false;
    camRef.current.lastX = e.clientX;
    camRef.current.lastY = e.clientY;
    setAutoRotate(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (camRef.current.dragging) {
      const dx = e.clientX - camRef.current.lastX;
      const dy = e.clientY - camRef.current.lastY;
      if (Math.hypot(dx, dy) > 3) camRef.current.moved = true;
      camRef.current.lastX = e.clientX;
      camRef.current.lastY = e.clientY;
      camRef.current.targetYaw += dx * 0.008;
      camRef.current.targetPitch = Math.max(
        0.16,
        Math.min(0.95, camRef.current.targetPitch + dy * 0.0055)
      );
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const hit = findPeakAtPoint(e.clientX - rect.left, e.clientY - rect.top);
    setHoveredIdx(hit);
  };

  const handlePointerUp = () => {
    camRef.current.dragging = false;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (camRef.current.moved) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const hit = findPeakAtPoint(e.clientX - rect.left, e.clientY - rect.top);
    if (hit !== null) {
      selectAndFramePeak(hit, focusMode);
      setAutoRotate(false);
    }
  };

  const resetView = () => {
    camRef.current.targetYaw = 0.06;
    camRef.current.targetPitch = 0.48;
    camRef.current.targetPanX = 0.5;
    camRef.current.targetPanZ = 0;
    setFocusMode(false);
    setZoom(1.02);
    setAutoRotate(false);
  };

  const selectedNode = peakNodes[selectedIdx] || peakNodes[0];
  const selectedPeak = selectedNode?.peak;
  const primaryTour = tours.find((t) => t.slug === selectedPeak?.tourSlugs[0]);
  const heightPercentOfFansipan = selectedPeak
    ? Math.round((selectedPeak.elevationM / MAX_REAL_ELEV_M) * 100)
    : 100;

  return (
    <section className="bg-topo-dark relative overflow-hidden py-18 text-stone-bg">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-ember">
              Sa bàn địa hình 3D tương tác · {peaks.length} đỉnh núi
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-stone-bg sm:text-4xl">
              Các đỉnh núi Tây Bắc & Đông Bắc
            </h2>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-stone-bg/80">
              Bấm trực tiếp vào <strong>bất kỳ đỉnh núi nào</strong> trên mô hình 3D để mở thông
              tin chi tiết, kéo chuột để xoay góc nhìn và bấm <strong>Cận cảnh đỉnh</strong> để
              xem rõ từng hình khối đặc trưng.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-stone-bg/75">
            <MoveHorizontal className="h-4 w-4 text-ember" />
            <span>Bấm trực tiếp vào đỉnh núi trên 3D</span>
          </div>
        </div>

        {/* FULL-WIDTH IMMERSIVE 3D STAGE WITH FLOATING PEAK POPOVER CARD */}
        <div className="relative mt-8 overflow-hidden rounded-3xl border border-stone-bg/15 bg-[#070E0A] shadow-2xl">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              handlePointerUp();
              setHoveredIdx(null);
            }}
            onClick={handleCanvasClick}
            className={`h-[480px] w-full sm:h-[580px] ${
              hoveredIdx !== null
                ? "cursor-pointer"
                : "cursor-grab active:cursor-grabbing"
            }`}
          />

          {/* Top-left compass & scale badge */}
          <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-stone-bg/15 bg-forest-dark/85 px-3.5 py-1.5 font-mono text-xs text-stone-bg/90 backdrop-blur-md">
            <Compass className="h-4 w-4 text-ember" />
            <span>Tỷ lệ thực · 462m → 3.143m</span>
          </div>

          {/* Left vertical Altitude Ruler */}
          {selectedPeak && (
            <div className="pointer-events-none absolute left-4 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-2xl border border-stone-bg/10 bg-forest-dark/80 px-2.5 py-3 backdrop-blur-md md:flex">
              <span className="font-mono text-[10px] text-stone-bg/70">3.143m</span>
              <div className="relative h-40 w-1.5 rounded-full bg-stone-bg/15">
                <div
                  style={{ height: `${heightPercentOfFansipan}%` }}
                  className="absolute bottom-0 left-0 right-0 rounded-full bg-gradient-to-t from-moss via-emerald-400 to-ember transition-all duration-300"
                />
                <div
                  style={{ bottom: `${heightPercentOfFansipan}%` }}
                  className="absolute left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-ember shadow transition-all duration-300"
                />
              </div>
              <span className="font-mono text-[10px] text-stone-bg/70">0m</span>
            </div>
          )}

          {/* Top-right 3D controls */}
          <div className="absolute right-4 top-4 flex items-center gap-1.5">
            <button
              onClick={() => selectAndFramePeak(selectedIdx, !focusMode)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold backdrop-blur-md transition-colors ${
                focusMode
                  ? "border-ember bg-ember text-white"
                  : "border-stone-bg/20 bg-forest-dark/85 text-stone-bg hover:border-ember hover:text-ember"
              }`}
            >
              <Focus className="h-4 w-4" />
              {focusMode ? "Toàn cảnh" : "Cận cảnh đỉnh"}
            </button>
            <button
              onClick={() => setAutoRotate((v) => !v)}
              title={autoRotate ? "Tạm dừng tự xoay" : "Bật tự xoay"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-bg/20 bg-forest-dark/85 text-stone-bg backdrop-blur-md hover:border-ember hover:text-ember"
            >
              {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.25).toFixed(2))))}
              title="Phóng to"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-bg/20 bg-forest-dark/85 text-stone-bg backdrop-blur-md hover:border-ember hover:text-ember"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
              title="Thu nhỏ"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-bg/20 bg-forest-dark/85 text-stone-bg backdrop-blur-md hover:border-ember hover:text-ember"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              onClick={resetView}
              title="Đặt lại góc nhìn"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-bg/20 bg-forest-dark/85 text-stone-bg backdrop-blur-md hover:border-ember hover:text-ember"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* FLOATING PEAK INFO CARD (appears right on the 3D stage when clicking any peak!) */}
          {cardOpen && selectedPeak && selectedNode && (
            <div className="absolute bottom-16 right-4 z-20 hidden w-[340px] rounded-3xl border border-stone-bg/20 bg-forest-dark/90 p-5 shadow-2xl backdrop-blur-xl lg:block">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ember/20 px-3 py-1 font-mono text-xs font-semibold text-ember">
                  <Mountain className="h-3.5 w-3.5" />
                  #{selectedPeak.order}/{peaks.length} · {heightPercentOfFansipan}% Fansipan
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      selectAndFramePeak(
                        (selectedIdx - 1 + peaks.length) % peaks.length,
                        focusMode
                      )
                    }
                    className="rounded-full border border-stone-bg/20 p-1 hover:border-ember hover:text-ember"
                    aria-label="Đỉnh trước"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() =>
                      selectAndFramePeak((selectedIdx + 1) % peaks.length, focusMode)
                    }
                    className="rounded-full border border-stone-bg/20 p-1 hover:border-ember hover:text-ember"
                    aria-label="Đỉnh sau"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setCardOpen(false)}
                    className="ml-1 rounded-full bg-white/10 p-1 hover:bg-ember"
                    aria-label="Đóng bảng thông tin"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {primaryTour?.coverImage && (
                <div className="mt-3.5 overflow-hidden rounded-2xl border border-stone-bg/10">
                  <img
                    src={primaryTour.coverImage}
                    alt={selectedPeak.name}
                    className="h-28 w-full object-cover"
                  />
                </div>
              )}

              <h3 className="mt-3 font-serif text-2xl font-bold text-white">
                {selectedPeak.name}
              </h3>
              {primaryTour && (
                <p className="text-sm text-stone-bg/75">{primaryTour.region}</p>
              )}

              <p className="mt-2.5 rounded-xl border border-ember/30 bg-ember/10 px-3 py-2 text-xs leading-relaxed text-stone-bg/95">
                <strong className="text-ember">Hình khối:</strong> {selectedNode.profile.shapeLabel}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-black/35 p-3">
                <div>
                  <p className="text-[11px] text-stone-bg/65">Độ cao</p>
                  <p className="font-mono text-sm font-bold text-ember">
                    {formatElevation(selectedPeak.elevationM)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-bg/65">Tổng cung</p>
                  <p className="font-mono text-sm font-bold text-white">
                    {selectedPeak.distanceKm} km
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-bg/65">Thời lượng</p>
                  <p className="font-mono text-sm font-bold text-white">
                    {primaryTour?.durationLabel || "2N2Đ"}
                  </p>
                </div>
              </div>

              {primaryTour && (
                <>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-bg/70">Độ khó</span>
                      <span className="font-mono font-bold text-white">
                        {primaryTour.difficultyScore}/10
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-10 gap-1">
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-full ${
                            idx < Math.round(primaryTour.difficultyScore)
                              ? "bg-ember"
                              : "bg-stone-bg/15"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-bg/15 pt-3.5">
                    <div>
                      <span className="block text-[11px] text-stone-bg/65">Trọn gói</span>
                      <span className="font-mono text-lg font-bold text-white">
                        {formatVnd(primaryTour.priceVnd)}
                      </span>
                    </div>
                    <Link
                      href={`/tours/${primaryTour.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ember px-4 py-2.5 text-xs font-semibold text-white shadow hover:bg-ember-dark"
                    >
                      Xem tour
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Bottom interactive peak pills */}
          <div className="absolute bottom-3.5 left-4 right-4 z-10">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {peaks.map((p, idx) => (
                <button
                  key={p.name}
                  onClick={() => {
                    selectAndFramePeak(idx, focusMode);
                    setAutoRotate(false);
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 font-mono text-xs backdrop-blur-md transition-all ${
                    idx === selectedIdx
                      ? "bg-ember font-semibold text-white shadow-md"
                      : "bg-forest-dark/80 text-stone-bg/85 hover:bg-moss/80 hover:text-white"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Peak Info Card (below canvas on smaller screens) */}
        {selectedPeak && selectedNode && primaryTour && (
          <div className="mt-4 rounded-3xl border border-stone-bg/15 bg-forest-mid/90 p-5 lg:hidden">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-white">{selectedPeak.name}</h3>
                <p className="text-sm text-stone-bg/75">{primaryTour.region}</p>
              </div>
              <span className="rounded-full bg-ember/20 px-3 py-1 font-mono text-xs font-bold text-ember">
                {formatElevation(selectedPeak.elevationM)}
              </span>
            </div>
            <p className="mt-2.5 text-sm text-stone-bg/90">{selectedNode.profile.shapeLabel}</p>
            <div className="mt-4 flex items-center justify-between border-t border-stone-bg/15 pt-3.5">
              <span className="font-mono text-lg font-bold text-white">
                {formatVnd(primaryTour.priceVnd)}
              </span>
              <Link
                href={`/tours/${primaryTour.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-white"
              >
                Xem chi tiết tour
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
