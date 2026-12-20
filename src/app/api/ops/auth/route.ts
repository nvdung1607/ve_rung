import { NextRequest, NextResponse } from "next/server";
import {
  defaultRouteForRole,
  getCurrentOpsUser,
  OPS_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/ops-auth";
import { getUserById, getUsers, toPublicUser, updateStaffUser } from "@/lib/ops-store";

export async function GET() {
  const user = await getCurrentOpsUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({
    authenticated: true,
    user,
    defaultRoute: defaultRouteForRole(user.role),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    const users = getUsers();
    const user = users.find(
      (u) =>
        u.username.toLowerCase() === identifier ||
        u.phone.replace(/\s/g, "") === identifier
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Sai tên đăng nhập (hoặc SĐT) hoặc mật khẩu." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Tài khoản này đang bị tạm khóa. Vui lòng liên hệ Admin." },
        { status: 403 }
      );
    }

    const token = signSessionToken(user.id, user.role);
    const pub = toPublicUser(user);

    const res = NextResponse.json({
      success: true,
      user: pub,
      defaultRoute: defaultRouteForRole(user.role),
    });

    res.cookies.set(OPS_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Đăng nhập thất bại" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const current = await getCurrentOpsUser();
  if (!current) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }
  const body = await req.json();
  const oldPassword = String(body.oldPassword || "");
  const newPassword = String(body.newPassword || "");

  if (newPassword.length < 6) {
    return NextResponse.json(
      { error: "Mật khẩu mới phải có ít nhất 6 ký tự." },
      { status: 400 }
    );
  }

  const fullUser = getUserById(current.id);
  if (!fullUser || !verifyPassword(oldPassword, fullUser.passwordHash)) {
    return NextResponse.json({ error: "Mật khẩu cũ không đúng." }, { status: 400 });
  }

  updateStaffUser(current.id, { password: newPassword }, current);
  return NextResponse.json({ success: true });
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(OPS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
