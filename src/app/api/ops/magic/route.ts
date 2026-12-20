import { NextResponse } from "next/server";
import { getBookingByMagic, submitCustomerMagicForm } from "@/lib/ops-store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code") || "";
  const token = searchParams.get("t") || "";
  const data = getBookingByMagic(code, token);
  if (!data) {
    return NextResponse.json(
      { error: "Link hồ sơ chuyến đi không hợp lệ hoặc đã hết hạn." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ...data,
    vietQrConfig: {
      bankId: process.env.VIETQR_BANK_ID || "MB",
      accountNo: process.env.VIETQR_ACCOUNT_NO || "0912000111",
      accountName: process.env.VIETQR_ACCOUNT_NAME || "CONG TY TNHH VE RUNG",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const updated = submitCustomerMagicForm(
      String(body.bookingCode || ""),
      String(body.token || ""),
      {
        fullName: String(body.fullName || ""),
        dob: String(body.dob || ""),
        gender: body.gender === "male" ? "male" : "female",
        idCardNumber: String(body.idCardNumber || ""),
        address: String(body.address || ""),
        emergencyContactName: String(body.emergencyContactName || ""),
        emergencyContactPhone: String(body.emergencyContactPhone || ""),
        healthStatus: String(body.healthStatus || "Khỏe mạnh"),
        dietaryNote: String(body.dietaryNote || ""),
        pickupPointId: String(body.pickupPointId || "pp_bigc"),
        transportMode: body.transportMode === "self_travel" ? "self_travel" : "with_group",
        medalName: String(body.medalName || ""),
        waiverSignatureData: body.waiverSignatureData
          ? String(body.waiverSignatureData)
          : undefined,
      }
    );
    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật hồ sơ." },
      { status: 400 }
    );
  }
}
