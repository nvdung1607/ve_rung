"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Loader2, Trees, User } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/ops/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại.");
      } else {
        const role = data.user?.role;
        if (role === "super_admin" || role === "admin" || role === "accountant") {
          router.push("/admin");
        } else if (role === "sale") {
          router.push("/sale");
        } else {
          router.push("/leader");
        }
      }
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-topo-dark px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-stone-bg/15 bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-dark text-ember">
            <Trees className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-forest-dark">
              Hệ thống Về Rừng
            </h1>
            <p className="text-sm text-sage">
              Đăng nhập dành cho Admin · Sale · Leader
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-bark">
              Tên đăng nhập hoặc SĐT
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin / sale1 / leader1..."
                className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-3 pl-10 pr-4 text-sm outline-none focus:border-moss"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-bark">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-3 pl-10 pr-4 text-sm outline-none focus:border-moss"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-ember py-3.5 text-sm font-semibold text-white shadow-md hover:bg-ember-dark disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Đang đăng nhập..." : "Đăng nhập hệ thống"}
          </button>
        </form>

        {/* Quick test accounts box */}
        <div className="mt-6 rounded-2xl border border-stone-border bg-stone-bg/70 p-4 text-xs text-bark/85">
          <p className="font-bold text-forest-dark">Tài khoản mẫu test phân quyền:</p>
          <ul className="mt-2 space-y-1 font-mono">
            <li>• Admin Chính: <strong>admin</strong> / <strong>verung2026</strong></li>
            <li>• Điều hành (Admin): <strong>admin2</strong> / <strong>123456</strong></li>
            <li>• Kế toán: <strong>ketoan1</strong> / <strong>123456</strong></li>
            <li>• Sale / CSKH: <strong>sale1</strong> / <strong>123456</strong></li>
            <li>• Leader: <strong>leader1</strong> / <strong>123456</strong></li>
          </ul>
        </div>

        <div className="mt-5 text-center">
          <Link href="/" className="text-sm text-sage hover:text-forest-dark">
            ← Quay lại trang chủ Về Rừng
          </Link>
        </div>
      </div>
    </div>
  );
}
