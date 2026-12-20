"use client";

import { useState } from "react";
import { CheckCircle2, ExternalLink, Star } from "lucide-react";
import type { SiteSettings, Tour } from "@/types";

export function ReviewForm({
  tours,
  settings,
}: {
  tours: Tour[];
  settings: SiteSettings;
}) {
  const [authorName, setAuthorName] = useState("");
  const [tourSlug, setTourSlug] = useState(tours[0]?.slug || "");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedbacks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, tourSlug, rating, quote }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể gửi cảm nhận.");
      } else {
        setDone(true);
        setAuthorName("");
        setQuote("");
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-12">
      <div className="rounded-3xl border border-stone-border bg-white p-6 sm:p-8 md:col-span-7">
        <h2 className="font-serif text-2xl font-bold text-forest-dark">
          Gửi cảm nhận trực tiếp lên web
        </h2>
        <p className="mt-1 text-xs text-sage">
          Đánh giá của bạn sẽ hiển thị ngay trên trang Nhật ký và trang chi tiết cung đường.
        </p>

        {done ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="font-semibold">Cảm ơn bạn đã chia sẻ cùng Về Rừng!</p>
                <p className="mt-1 text-xs">
                  Cảm nhận của bạn đã được lưu và hiển thị trong mục Feedback khách hàng.
                </p>
              </div>
            </div>
            <button
              onClick={() => setDone(false)}
              className="mt-3 text-xs font-semibold text-emerald-700 underline"
            >
              Viết thêm đánh giá khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-bark">
                  Tên của bạn *
                </label>
                <input
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="VD: Minh Anh"
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 px-3.5 py-2.5 text-sm outline-none focus:border-moss"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-bark">
                  Cung đường đã đi
                </label>
                <select
                  value={tourSlug}
                  onChange={(e) => setTourSlug(e.target.value)}
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 px-3.5 py-2.5 text-sm outline-none focus:border-moss"
                >
                  {tours.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-bark">
                Mức độ hài lòng
              </label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? "fill-ember text-ember" : "text-stone-border"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-bark">
                Cảm nhận về chuyến đi *
              </label>
              <textarea
                required
                rows={4}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Chia sẻ trải nghiệm của bạn về cung đường, leader, bữa ăn trên lán..."
                className="w-full rounded-xl border border-stone-border bg-stone-bg/50 p-3.5 text-sm outline-none focus:border-moss"
              />
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-ember py-3 text-sm font-semibold text-white hover:bg-ember-dark disabled:opacity-60"
            >
              {submitting ? "Đang gửi..." : "Gửi cảm nhận"}
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-col justify-between rounded-3xl bg-forest-dark p-6 text-stone-bg sm:p-8 md:col-span-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ember">
            Hoặc đánh giá trên Facebook
          </p>
          <h3 className="mt-2 font-serif text-2xl font-bold text-white">
            2 bước nhanh trên điện thoại
          </h3>
          <ol className="mt-5 space-y-4 text-sm text-stone-bg/85">
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ember font-mono text-xs font-bold text-white">
                1
              </span>
              <span>Bấm nút bên dưới để mở trang Facebook chính thức của {settings.brandName}.</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ember font-mono text-xs font-bold text-white">
                2
              </span>
              <span>Chọn tab &ldquo;Đánh giá&rdquo;, bấm &ldquo;Có&rdquo; và chia sẻ kỷ niệm cùng vài tấm ảnh đẹp nhất chuyến đi.</span>
            </li>
          </ol>
        </div>

        <a
          href={settings.contact.facebookReviewUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ember px-5 py-3 text-sm font-semibold text-white hover:bg-ember-dark"
        >
          Mở trang đánh giá Facebook
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
