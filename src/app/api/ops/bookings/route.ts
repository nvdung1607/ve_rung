import { NextResponse } from "next/server";
import { getCurrentOpsUser } from "@/lib/ops-auth";
import { createBooking, updateBookingAction } from "@/lib/ops-store";

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  try {
    const body = await request.json();
    const result = createBooking(
      {
        departureId: String(body.departureId || ""),
        groupCode: String(body.groupCode || ""),
        fullName: String(body.fullName || ""),
        phone: String(body.phone || ""),
        email: String(body.email || ""),
        gender: body.gender === "male" ? "male" : "female",
        dob: String(body.dob || ""),
        address: String(body.address || "Hà Nội"),
        idCardNumber: String(body.idCardNumber || ""),
        medalName: String(body.medalName || ""),
        emergencyContactName: String(body.emergencyContactName || ""),
        emergencyContactPhone: String(body.emergencyContactPhone || ""),
        healthStatus: String(body.healthStatus || "Khỏe mạnh"),
        dietaryNote: String(body.dietaryNote || ""),
        transportMode: body.transportMode === "self_travel" ? "self_travel" : "with_group",
        pickupPointId: String(body.pickupPointId || "pp_bigc"),
        unitPriceVnd: body.unitPriceVnd ? Number(body.unitPriceVnd) : undefined,
        discountVnd: Number(body.discountVnd || 0),
        creditUsedVnd: Number(body.creditUsedVnd || 0),
        depositVnd: Number(body.depositVnd || 0),
        isHoldOnly: Boolean(body.isHoldOnly),
        proofImageUrl: String(body.proofImageUrl || ""),
        referrerStaffId: body.referrerStaffId ? String(body.referrerStaffId) : null,
        note: String(body.note || ""),
      },
      actor
    );

    return NextResponse.json({
      ok: true,
      ...result,
      commissionRate: result.isReturning ? 0.01 : 0.04,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tạo booking." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor || actor.role === "leader") {
    return NextResponse.json({ error: "Không có quyền chỉnh sửa đơn." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const bookingId = String(body.bookingId || "");
    const action = String(body.action || "edit") as
      | "edit"
      | "reschedule"
      | "cancel_credit"
      | "cancel_refund";
    const updated = updateBookingAction(bookingId, action, body, actor);
    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật booking." },
      { status: 400 }
    );
  }
}
