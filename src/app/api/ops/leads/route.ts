import { NextResponse } from "next/server";
import { getCurrentOpsUser } from "@/lib/ops-auth";
import { createOpsLead, updateOpsLead } from "@/lib/ops-store";
import type { LeadSource, LeadStatus } from "@/types/ops";

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor || actor.role === "leader") {
    return NextResponse.json({ error: "Không có quyền tạo Lead." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const lead = createOpsLead({
      customerName: String(body.customerName || ""),
      phone: String(body.phone || ""),
      tourSlug: String(body.tourSlug || ""),
      tourName: String(body.tourName || ""),
      preferredDate: String(body.preferredDate || ""),
      guestCount: Number(body.guestCount || 1),
      source: (body.source || "zalo") as LeadSource,
      assignedSaleId: actor.role === "sale" ? actor.id : body.assignedSaleId || null,
      note: String(body.note || ""),
      actor,
    });
    return NextResponse.json({ ok: true, lead });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tạo Lead." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor || actor.role === "leader") {
    return NextResponse.json({ error: "Không có quyền cập nhật Lead." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const lead = updateOpsLead(
      String(body.leadId || ""),
      {
        status: body.status ? (String(body.status) as LeadStatus) : undefined,
        lostReason: body.lostReason !== undefined ? String(body.lostReason) : undefined,
        assignedSaleId: body.assignedSaleId ? String(body.assignedSaleId) : undefined,
        nextFollowupAt: body.nextFollowupAt !== undefined ? String(body.nextFollowupAt) : undefined,
        noteContent: body.noteContent ? String(body.noteContent) : undefined,
      },
      actor
    );
    return NextResponse.json({ ok: true, lead });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật Lead." },
      { status: 400 }
    );
  }
}
