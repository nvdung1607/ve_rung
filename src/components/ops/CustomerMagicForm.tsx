"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, FileSignature, Loader2, ShieldCheck, Trees } from "lucide-react";
import type { CrmCustomer, Departure, OpsBooking, PickupPoint } from "@/types/ops";
import { formatVnd } from "@/lib/utils";

interface MagicPayload {
  booking: OpsBooking;
  customer: CrmCustomer;
  departure: Departure;
  pickupPoints: PickupPoint[];
  vietQrConfig: { bankId: string; accountNo: string; accountName: string };
}

export function CustomerMagicForm({ bookingCode }: { bookingCode: string }) {
  const searchParams = useSearchParams();
  const token = searchParams.get("t") || "";

  const [data, setData] = useState<MagicPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"male" | "female">("female");
  const [idCardNumber, setIdCardNumber] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [healthStatus, setHealthStatus] = useState("Khỏe mạnh");
  const [dietaryNote, setDietaryNote] = useState("");
  const [pickupPointId, setPickupPointId] = useState("");
  const [transportMode, setTransportMode] = useState<"with_group" | "self_travel">("with_group");
  const [medalName, setMedalName] = useState("");
  const [agreeWaiver, setAgreeWaiver] = useState(false);
  const [signatureName, setSignatureName] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/ops/magic?code=${encodeURIComponent(bookingCode)}&t=${encodeURIComponent(token)}`
        );
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Link không hợp lệ.");
          return;
        }
        setData(json);
        setFullName(json.customer.fullName || "");
        setDob(json.customer.dob || "");
        setGender(json.customer.gender || "female");
        setIdCardNumber(json.customer.idCardNumber || "");
        setAddress(json.customer.address || "");
        setEmergencyContactName(json.customer.emergencyContactName || "");
        setEmergencyContactPhone(json.customer.emergencyContactPhone || "");
        setHealthStatus(json.customer.healthStatus || "Khỏe mạnh");
        setDietaryNote(json.booking.dietaryNote || json.customer.dietaryNote || "");
        setPickupPointId(json.booking.pickupPointId || json.pickupPoints?.[0]?.id || "");
        setTransportMode(json.booking.transportMode || "with_group");
        setMedalName(json.booking.medalName || json.customer.defaultMedalName || "");
        setSignatureName(json.booking.waiverSignatureData || json.customer.fullName || "");
        setAgreeWaiver(Boolean(json.booking.waiverSignedAt));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [bookingCode, token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreeWaiver || !signatureName.trim()) {
      setError("Vui lòng tích đồng ý và nhập họ tên ký xác nhận Bản Miễn trừ trách nhiệm.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/ops/magic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode,
          token,
          fullName,
          dob,
          gender,
          idCardNumber,
          address,
          emergencyContactName,
          emergencyContactPhone,
          healthStatus,
          dietaryNote,
          pickupPointId,
          transportMode,
          medalName,
          waiverSignatureData: signatureName.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không lưu được hồ sơ.");
        return;
      }
      setSavedOk(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-bg">
        <Loader2 className="h-7 w-7 animate-spin text-forest-dark" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-bg p-6">
        <div className="max-w-md rounded-3xl border border-stone-border bg-white p-8 text-center">
          <p className="font-serif text-xl font-bold text-bark">Không tìm thấy hồ sơ chuyến đi</p>
          <p className="mt-2 text-sm text-sage">{error}</p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-full bg-forest-dark px-5 py-2.5 text-xs font-bold text-white"
          >
            Về trang chủ Về Rừng
          </Link>
        </div>
      </div>
    );
  }

  const qrUrl = `https://img.vietqr.io/image/${data.vietQrConfig.bankId}-${data.vietQrConfig.accountNo}-compact2.png?amount=${data.booking.remainingVnd}&addInfo=${encodeURIComponent(`${data.booking.bookingCode} ${fullName}`)}&accountName=${encodeURIComponent(data.vietQrConfig.accountName)}`;

  return (
    <div className="min-h-screen bg-stone-bg px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-3xl bg-forest-dark p-6 text-white">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ember-light">
            <Trees className="h-4 w-4" /> Về Rừng · Hồ sơ Khách hàng & E-Waiver
          </div>
          <h1 className="mt-2 font-serif text-2xl font-bold">{data.departure.tourName}</h1>
          <p className="mt-1 text-sm text-white/80">
            Mã đơn: <strong>{data.booking.bookingCode}</strong> · Ngày đi:{" "}
            <strong>
              {data.departure.startDate} → {data.departure.endDate}
            </strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            <span className="rounded-full bg-white/15 px-3 py-1">
              Đã thanh toán: <strong>{formatVnd(data.booking.paidVnd)}</strong>
            </span>
            <span className="rounded-full bg-ember px-3 py-1">
              Còn lại: <strong>{formatVnd(data.booking.remainingVnd)}</strong>
            </span>
          </div>
        </div>

        {savedOk && (
          <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-900">
            <CheckCircle2 className="mr-1.5 inline h-5 w-5 text-emerald-700" />
            <strong>Hoàn tất hồ sơ & Ký Miễn trừ trách nhiệm thành công!</strong> Cảm ơn bạn,
            hệ thống đã cập nhật thông tin mua bảo hiểm & khắc huy chương cho chuyến đi.
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-stone-border bg-white p-6"
        >
          <h2 className="font-serif text-lg font-bold text-bark">
            1. Thông tin Cá nhân (Mua Bảo hiểm & Đăng ký Biên phòng)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-sage">Họ và tên (đúng CCCD) *</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Số CCCD *</label>
              <input
                value={idCardNumber}
                onChange={(e) => setIdCardNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Ngày sinh *</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Giới tính</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "male" | "female")}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
              >
                <option value="female">Nữ</option>
                <option value="male">Nam</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-sage">Địa chỉ thường trú *</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Người liên hệ khẩn cấp *</label>
              <input
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="VD: Nguyễn Văn A (Bố/Vợ)"
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">SĐT khẩn cấp *</label>
              <input
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <h2 className="pt-2 font-serif text-lg font-bold text-bark">
            2. Điểm đón, Sức khỏe & Khắc Huy chương
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-sage">Điểm đón xe</label>
              <select
                value={pickupPointId}
                onChange={(e) => setPickupPointId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
              >
                {data.pickupPoints.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.defaultTime})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Hình thức di chuyển</label>
              <select
                value={transportMode}
                onChange={(e) =>
                  setTransportMode(e.target.value as "with_group" | "self_travel")
                }
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
              >
                <option value="with_group">Đi cùng xe đoàn</option>
                <option value="self_travel">Tự túc di chuyển</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Tên khắc Huy chương *</label>
              <input
                value={medalName}
                onChange={(e) => setMedalName(e.target.value)}
                placeholder="VD: NGUYEN THU HA"
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm uppercase"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-sage">Ăn chay / Dị ứng thực phẩm</label>
              <input
                value={dietaryNote}
                onChange={(e) => setDietaryNote(e.target.value)}
                placeholder="Để trống nếu ăn bình thường"
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-sage">Tình trạng sức khỏe / Bệnh nền</label>
              <input
                value={healthStatus}
                onChange={(e) => setHealthStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-amber-950">
              <FileSignature className="h-4 w-4 text-ember" />
              3. Bản Miễn trừ Trách nhiệm & Cam kết An toàn (E-Waiver)
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-amber-900">
              Tôi xác nhận đã hiểu rõ đặc thù của hoạt động leo núi / trekking địa hình rừng núi,
              cam kết tự chịu trách nhiệm về tình trạng sức khỏe cá nhân đã khai báo trung thực ở
              trên, tuân thủ tuyệt đối hướng dẫn của Leader trong suốt hành trình và không tự ý
              tách đoàn hay xả rác vào rừng.
            </p>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-bold text-bark">
              <input
                type="checkbox"
                checked={agreeWaiver}
                onChange={(e) => setAgreeWaiver(e.target.checked)}
              />
              Tôi đã đọc, hiểu và đồng ý với toàn bộ điều khoản an toàn của Về Rừng.
            </label>
            <div className="mt-3">
              <label className="text-xs font-semibold text-sage">
                Ký xác nhận điện tử (Gõ đầy đủ Họ và tên của bạn) *
              </label>
              <input
                value={signatureName}
                onChange={(e) => setSignatureName(e.target.value)}
                placeholder="VD: Nguyễn Thu Hà"
                className="mt-1 w-full rounded-xl border border-stone-border bg-white px-3 py-2 font-serif text-base italic"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-forest-dark py-3.5 text-sm font-bold text-white hover:bg-moss disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {saving ? "Đang lưu hồ sơ..." : "Xác nhận Hồ sơ & Ký E-Waiver"}
          </button>
        </form>

        {data.booking.remainingVnd > 0 && (
          <div className="rounded-3xl border border-stone-border bg-white p-6 text-center">
            <h3 className="font-serif text-lg font-bold text-bark">
              Thanh toán phần còn lại ({formatVnd(data.booking.remainingVnd)})
            </h3>
            <p className="mt-1 text-xs text-sage">
              Quét mã VietQR bên dưới — nội dung chuyển khoản đã điền sẵn mã đơn{" "}
              <strong>{data.booking.bookingCode}</strong>.
            </p>
            <img
              src={qrUrl}
              alt="VietQR"
              className="mx-auto mt-3 h-56 w-56 rounded-2xl border border-stone-border bg-white object-contain"
            />
          </div>
        )}
      </div>
    </div>
  );
}
