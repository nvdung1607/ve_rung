import { NextResponse } from "next/server";
import { getCurrentOpsUser } from "@/lib/ops-auth";
import { createTripExpense, verifyTripExpense } from "@/lib/ops-store";
import type { ExpenseCategory } from "@/types/ops";

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor || actor.role === "sale") {
    return NextResponse.json({ error: "Không có quyền thêm chi phí chuyến đi." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const expense = createTripExpense(
      {
        departureId: String(body.departureId || ""),
        category: (body.category || "other") as ExpenseCategory,
        description: String(body.description || ""),
        amountVnd: Number(body.amountVnd || 0),
        paidBy: body.paidBy === "company" && actor.role !== "leader" ? "company" : "leader_cash",
        receiptImageUrl: String(body.receiptImageUrl || ""),
      },
      actor
    );
    return NextResponse.json({ ok: true, expense });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi thêm chi phí." },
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
    return NextResponse.json({ error: "Chỉ Kế toán/Admin được duyệt chi phí." }, { status: 403 });
  }

  try {
    const body = await request.json();
    verifyTripExpense(
      String(body.expenseId || ""),
      body.decision === "rejected" ? "rejected" : "approved",
      actor
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi duyệt chi phí." },
      { status: 400 }
    );
  }
}
