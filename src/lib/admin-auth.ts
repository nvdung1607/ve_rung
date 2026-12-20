import crypto from "crypto";
import { cookies } from "next/headers";
import { getCurrentOpsUser } from "./ops-auth";

export const ADMIN_COOKIE_NAME = "verung_admin_session";

function getSecret(): string {
  return process.env.ADMIN_PASSWORD || "verung2026";
}

export function createAdminToken(): string {
  const secret = getSecret();
  return crypto
    .createHmac("sha256", secret)
    .update("verung-admin-authenticated-v1")
    .digest("hex");
}

export function verifyPassword(input: string): boolean {
  const expected = getSecret();
  if (!input || input.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(input), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const user = await getCurrentOpsUser();
  if (
    user &&
    (user.role === "super_admin" || user.role === "admin" || user.role === "accountant")
  ) {
    return true;
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;
  return token === createAdminToken();
}
