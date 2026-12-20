import { NextResponse } from "next/server";
import { getCurrentOpsUser } from "@/lib/ops-auth";
import { updateCheckin } from "@/lib/ops-store";
import type { CheckinStatus, PaymentMethod } from "@/types/ops";

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor || actor.role === "sale" || actor.role === "accountant") {
    return NextResponse.json({ error: "Không có quyền điểm danh." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const booking = updateCheckin(
      {
        bookingId: String(body.bookingId || ""),
        checkinStatus: (body.checkinStatus || "boarded") as CheckinStatus,
        collectAmountVnd: body.collectAmountVnd ? Number(body.collectAmountVnd) : 0,
        collectMethod: (body.collectMethod || "cash") as PaymentMethod,
        proofImageUrl: String(body.proofImageUrl || ""),
      },
      actor
    );
    return NextResponse.json({ ok: true, booking });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi điểm danh." },
      { status: 400 }
    );
  }
}
