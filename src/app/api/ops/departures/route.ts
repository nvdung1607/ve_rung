import { NextResponse } from "next/server";
import { getCurrentOpsUser } from "@/lib/ops-auth";
import { createDeparture, getDepartures, updateDeparture } from "@/lib/ops-store";
import { getTours } from "@/lib/data-store";

export async function GET() {
  const actor = await getCurrentOpsUser();
  if (!actor) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  return NextResponse.json({ departures: getDepartures() });
}

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor || (actor.role !== "super_admin" && actor.role !== "admin")) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền tạo chuyến đi." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tourSlug = String(body.tourSlug || "");
    const tour = (await getTours()).find((t) => t.slug === tourSlug);
    if (!tour) {
      return NextResponse.json({ error: "Không tìm thấy cung đường." }, { status: 400 });
    }

    const leaders: {
      leaderId: string;
      tripRole: "main" | "sup";
      baseSalaryVnd: number;
      allowanceVnd?: number;
      cashAdvanceVnd?: number;
    }[] = [];

    if (body.mainLeaderId) {
      leaders.push({
        leaderId: String(body.mainLeaderId),
        tripRole: "main",
        baseSalaryVnd: Number(body.mainSalaryVnd || 1800000),
        allowanceVnd: Number(body.mainAllowanceVnd || 300000),
        cashAdvanceVnd: Number(body.cashAdvanceVnd || 0),
      });
    }
    if (body.supLeaderId && body.supLeaderId !== body.mainLeaderId) {
      leaders.push({
        leaderId: String(body.supLeaderId),
        tripRole: "sup",
        baseSalaryVnd: Number(body.supSalaryVnd || 1200000),
        allowanceVnd: Number(body.supAllowanceVnd || 200000),
      });
    }

    const created = createDeparture(
      {
        tourSlug: tour.slug,
        tourName: tour.name,
        tourShortName: tour.name.split("—")[0].trim(),
        coverImage: tour.coverImage,
        startDate: String(body.startDate || ""),
        endDate: String(body.endDate || ""),
        priceVnd: Number(body.priceVnd || tour.priceVnd),
        minGuests: Number(body.minGuests || 6),
        maxGuests: Number(body.maxGuests || tour.maxGuests || 15),
        vehicleInfo: String(body.vehicleInfo || ""),
        driverName: String(body.driverName || ""),
        driverPhone: String(body.driverPhone || ""),
        porterLeaderName: String(body.porterLeaderName || ""),
        porterLeaderPhone: String(body.porterLeaderPhone || ""),
        porterCount: Number(body.porterCount || 0),
        campInfo: String(body.campInfo || ""),
        zaloGroupUrl: String(body.zaloGroupUrl || ""),
        leaders,
      },
      actor
    );

    return NextResponse.json({ ok: true, departure: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tạo chuyến đi." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  try {
    const body = await request.json();
    const id = String(body.departureId || "");

    // Leaders can only submit settlement
    if (actor.role === "leader") {
      if (body.settlementStatus !== "submitted") {
        return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
      }
      const updated = updateDeparture(id, { settlementStatus: "submitted" }, actor);
      return NextResponse.json({ ok: true, departure: updated });
    }

    if (actor.role !== "super_admin" && actor.role !== "admin" && actor.role !== "accountant") {
      return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
    }

    const updated = updateDeparture(id, body, actor);
    return NextResponse.json({ ok: true, departure: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật chuyến đi." },
      { status: 400 }
    );
  }
}
