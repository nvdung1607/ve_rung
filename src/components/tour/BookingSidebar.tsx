"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, MessageCircle, Phone, Users } from "lucide-react";
import type { SiteSettings, Tour } from "@/types";
import { formatVnd } from "@/lib/utils";

export function BookingSidebar({
  tour,
  settings,
}: {
  tour: Tour;
  settings: SiteSettings;
}) {
  const [preferredDate, setPreferredDate] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tourSlug: tour.slug,
          tourName: tour.name,
          preferredDate,
          guestCount,
          fullName,
          phone,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Có lỗi xảy ra, vui lòng thử lại.");
      } else {
        setSuccessMsg(data.message);
        setPhone("");
        setNote("");
      }
    } catch {
      setError("Không thể kết nối máy chủ. Bạn có thể nhắn trực tiếp qua Zalo bên dưới.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="booking" className="sticky top-24 overflow-hidden rounded-3xl border border-stone-border bg-white shadow-lg">
      <div className="bg-gradient-to-br from-forest-dark via-moss to-forest-dark p-6 text-white">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ember">
          Chi phí trọn gói · Cọc {tour.depositPercent}%
        </p>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="font-mono text-3xl font-bold">{formatVnd(tour.priceVnd)}</span>
          {tour.originalPriceVnd && (
            <span className="font-mono text-sm text-stone-bg/55 line-through">
              {formatVnd(tour.originalPriceVnd)}
            </span>
          )}
        </div>
        <p className="mt-1.5 text-sm text-stone-bg/80">
          Tối đa {tour.maxGuests} khách / đoàn · Khởi hành từ Hà Nội
        </p>
      </div>

      <div className="p-6">
        <h3 className="font-serif text-xl font-bold text-forest-dark">
          Để lại số, Về Rừng gọi tư vấn lịch đi
        </h3>
        <p className="mt-1 text-sm text-sage">
          Tư vấn miễn phí thể lực, đồ cần chuẩn bị & kiểm tra lịch khởi hành gần nhất.
        </p>

        {successMsg ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">Đăng ký thành công!</p>
                <p className="mt-1 text-xs leading-relaxed">{successMsg}</p>
              </div>
            </div>
            <button
              onClick={() => setSuccessMsg("")}
              className="mt-3 text-xs font-semibold text-emerald-700 underline"
            >
              Gửi thêm yêu cầu khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-bark">
                Ngày dự kiến đi
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                <input
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-moss"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-bark">Số người</label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
                    className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-moss"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-bark">Tên của bạn</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Minh Anh"
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 px-3 py-2.5 text-sm outline-none focus:border-moss"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-bark">
                Số điện thoại / Zalo <span className="text-ember">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-moss"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-bark">
                Ghi chú (tùy chọn)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Nhóm chưa leo núi bao giờ, muốn thuê thêm gậy..."
                className="w-full rounded-xl border border-stone-border bg-stone-bg/50 px-3 py-2 text-sm outline-none focus:border-moss"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-ember py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-ember-dark disabled:opacity-60"
            >
              {submitting ? "Đang gửi..." : "Đăng ký giữ chỗ & nhận tư vấn"}
            </button>
          </form>
        )}

        <div className="mt-4 border-t border-stone-border/70 pt-4">
          <a
            href={`https://zalo.me/${settings.contact.zalo}`}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#0068FF]/30 bg-[#0068FF]/5 py-2.5 text-sm font-semibold text-[#0068FF] transition-colors hover:bg-[#0068FF] hover:text-white"
          >
            <MessageCircle className="h-4 w-4" />
            Nhắn Zalo {settings.contact.phone}
          </a>
        </div>
      </div>
    </div>
  );
}
