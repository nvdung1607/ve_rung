import { NextResponse } from "next/server";
import { getCurrentOpsUser } from "@/lib/ops-auth";
import { recordPaymentTransaction, verifyPaymentTransaction } from "@/lib/ops-store";
import type { PaymentMethod, PaymentType } from "@/types/ops";

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  try {
    const body = await request.json();
    const tx = recordPaymentTransaction(
      {
        bookingId: String(body.bookingId || ""),
        type: (body.type || "balance") as PaymentType,
        method: (body.method || "bank_transfer") as PaymentMethod,
        amountVnd: Number(body.amountVnd || 0),
        proofImageUrl: String(body.proofImageUrl || ""),
        note: String(body.note || ""),
      },
      actor
    );
    return NextResponse.json({ ok: true, transaction: tx });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi ghi nhận thanh toán." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const actor = await getCurrentOpsUser();
  if (
    !actor ||
    (actor.role !== "super_admin" && actor.role !== "admin" && actor.role !== "accountant")
  ) {
    return NextResponse.json({ error: "Chỉ Kế toán/Admin được duyệt giao dịch." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tx = verifyPaymentTransaction(
      String(body.transactionId || ""),
      body.decision === "rejected" ? "rejected" : "verified",
      actor
    );
    return NextResponse.json({ ok: true, transaction: tx });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi duyệt giao dịch." },
      { status: 400 }
    );
  }
}
