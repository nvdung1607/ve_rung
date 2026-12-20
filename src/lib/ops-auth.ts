import crypto from "crypto";
import { cookies } from "next/headers";
import type { PublicStaffUser, StaffRole } from "@/types/ops";
import { getUserById } from "./ops-store";

export const OPS_COOKIE_NAME = "verung_ops_session";

function getSecret(): string {
  return process.env.ADMIN_SECRET || "verung-ops-secret-2026-default";
}

export function hashPassword(password: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`pw:${password}`)
    .digest("hex");
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const computed = hashPassword(password);
  const a = Buffer.from(computed);
  const b = Buffer.from(storedHash);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface SessionPayload {
  uid: string;
  role: StaffRole;
  exp: number;
}

export function signSessionToken(uid: string, role: StaffRole): string {
  const payload: SessionPayload = {
    uid,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (!payload.uid || !payload.role || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getCurrentOpsUser(): Promise<PublicStaffUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(OPS_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const user = getUserById(payload.uid);
  if (!user || !user.isActive) return null;
  const { passwordHash: _ignored, ...pub } = user;
  void _ignored;
  return pub;
}

/**
 * RBAC account creation rules:
 * - super_admin: can create admin, accountant, sale, leader
 * - admin: can create accountant, sale, leader ONLY
 * - accountant / sale / leader: cannot create accounts
 */
export function getCreatableRoles(actorRole: StaffRole): StaffRole[] {
  if (actorRole === "super_admin") return ["admin", "accountant", "sale", "leader"];
  if (actorRole === "admin") return ["accountant", "sale", "leader"];
  return [];
}

export function canCreateRole(actorRole: StaffRole, targetRole: StaffRole): boolean {
  return getCreatableRoles(actorRole).includes(targetRole);
}

export function canManageUser(actorRole: StaffRole, targetRole: StaffRole): boolean {
  if (actorRole === "super_admin") return targetRole !== "super_admin";
  if (actorRole === "admin") {
    return targetRole === "accountant" || targetRole === "sale" || targetRole === "leader";
  }
  return false;
}

export function defaultRouteForRole(role: StaffRole): string {
  if (role === "super_admin" || role === "admin" || role === "accountant") return "/admin";
  if (role === "sale") return "/sale";
  return "/leader";
}
