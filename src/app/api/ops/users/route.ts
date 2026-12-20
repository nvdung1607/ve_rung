import { NextResponse } from "next/server";
import {
  canCreateRole,
  canManageUser,
  getCreatableRoles,
  getCurrentOpsUser,
} from "@/lib/ops-auth";
import {
  createStaffUser,
  getPublicUsers,
  getUserById,
  toggleUserActive,
  updateStaffUser,
} from "@/lib/ops-store";
import type { StaffRole } from "@/types/ops";

export async function GET() {
  const actor = await getCurrentOpsUser();
  if (!actor || (actor.role !== "super_admin" && actor.role !== "admin" && actor.role !== "accountant")) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 403 });
  }
  return NextResponse.json({
    users: getPublicUsers(),
    creatableRoles: getCreatableRoles(actor.role),
  });
}

export async function POST(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const role = String(body.role || "") as StaffRole;
    if (!canCreateRole(actor.role, role)) {
      return NextResponse.json(
        { error: `Tài khoản ${actor.role} không có quyền tạo vai trò "${role}".` },
        { status: 403 }
      );
    }

    const password = String(body.password || "");
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu phải có tối thiểu 6 ký tự." },
        { status: 400 }
      );
    }

    const created = createStaffUser(
      {
        username: String(body.username || ""),
        password,
        fullName: String(body.fullName || ""),
        phone: String(body.phone || ""),
        email: String(body.email || ""),
        gender: body.gender === "female" ? "female" : "male",
        birthday: String(body.birthday || "1998-01-01"),
        idCardNumber: String(body.idCardNumber || ""),
        address: String(body.address || ""),
        role,
        leaderLevel: body.leaderLevel || null,
        specialtyTours: String(body.specialtyTours || ""),
        monthlyKpiVnd: Number(body.monthlyKpiVnd || 0),
        commissionRate: Number(body.commissionRate ?? 0.04),
        bankName: String(body.bankName || ""),
        bankAccount: String(body.bankAccount || ""),
        bankOwner: String(body.bankOwner || ""),
        bankInfo: String(body.bankInfo || ""),
        notes: String(body.notes || ""),
      },
      actor
    );

    return NextResponse.json({ ok: true, user: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tạo tài khoản." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const actor = await getCurrentOpsUser();
  if (!actor) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const userId = String(body.userId || "");
    const target = getUserById(userId);
    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản." }, { status: 404 });
    }
    if (!canManageUser(actor.role, target.role)) {
      return NextResponse.json(
        { error: "Bạn không có quyền chỉnh sửa tài khoản này." },
        { status: 403 }
      );
    }

    if (typeof body.isActive === "boolean" && Object.keys(body).length === 2) {
      const updated = toggleUserActive(userId, body.isActive, actor);
      return NextResponse.json({ ok: true, user: updated });
    }

    const updated = updateStaffUser(userId, body, actor);
    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật tài khoản." },
      { status: 400 }
    );
  }
}
