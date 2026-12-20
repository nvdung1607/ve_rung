"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Link2,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Trees,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type {
  CrmCustomer,
  Departure,
  LeadSource,
  LeadStatus,
  OpsBooking,
  OpsLead,
  PickupPoint,
  PublicStaffUser,
} from "@/types/ops";
import { formatVnd } from "@/lib/utils";

interface SaleWorkspace {
  user: PublicStaffUser;
  pickupPoints: PickupPoint[];
  customers: CrmCustomer[];
  departures: Departure[];
  occupiedByDep?: Record<string, number>;
  bookings: OpsBooking[];
  leads: OpsLead[];
  tours: { slug: string; name: string; priceVnd: number }[];
  vietQrConfig: { bankId: string; accountNo: string; accountName: string };
}

const LEAD_STATUS_META: Record<LeadStatus, { label: string; cls: string }> = {
  new: { label: "Mới về", cls: "bg-red-100 text-red-800" },
  contacted: { label: "Đã liên hệ", cls: "bg-blue-100 text-blue-800" },
  considering: { label: "Đang cân nhắc", cls: "bg-amber-100 text-amber-800" },
  holding: { label: "Đang giữ chỗ", cls: "bg-purple-100 text-purple-800" },
  converted: { label: "Đã chốt cọc", cls: "bg-emerald-100 text-emerald-800" },
  lost: { label: "Rớt đơn", cls: "bg-slate-200 text-slate-700" },
};

function buildVietQrUrl(
  cfg: { bankId: string; accountNo: string; accountName: string },
  amount: number,
  info: string
): string {
  const q = new URLSearchParams({
    amount: String(Math.max(0, Math.round(amount))),
    addInfo: info,
    accountName: cfg.accountName,
  });
  return `https://img.vietqr.io/image/${cfg.bankId}-${cfg.accountNo}-compact2.png?${q.toString()}`;
}

export function SalePortal() {
  const router = useRouter();
  const [data, setData] = useState<SaleWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "dashboard" | "leads" | "new_booking" | "my_orders" | "my_crm"
  >("dashboard");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Lead pipeline state
  const [leadStatusFilter, setLeadStatusFilter] = useState<LeadStatus | "all">("all");
  const [showAddLead, setShowAddLead] = useState(false);
  const [nlName, setNlName] = useState("");
  const [nlPhone, setNlPhone] = useState("");
  const [nlTourSlug, setNlTourSlug] = useState("lao-than");
  const [nlDate, setNlDate] = useState("");
  const [nlGuests, setNlGuests] = useState(2);
  const [nlSource, setNlSource] = useState<LeadSource>("zalo");
  const [nlNote, setNlNote] = useState("");
  const [leadNoteDrafts, setLeadNoteDrafts] = useState<Record<string, string>>({});

  // New booking form state
  const [departureId, setDepartureId] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<"male" | "female">("female");
  const [dob, setDob] = useState("1998-01-01");
  const [address, setAddress] = useState("Hà Nội");
  const [idCardNumber, setIdCardNumber] = useState("");
  const [medalName, setMedalName] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [healthStatus, setHealthStatus] = useState("Khỏe mạnh");
  const [dietaryNote, setDietaryNote] = useState("");
  const [pickupPointId, setPickupPointId] = useState("");
  const [transportMode, setTransportMode] = useState<"with_group" | "self_travel">("with_group");
  const [isHoldOnly, setIsHoldOnly] = useState(false);
  const [depositVnd, setDepositVnd] = useState(1500000);
  const [discountVnd, setDiscountVnd] = useState(0);
  const [creditUsedVnd, setCreditUsedVnd] = useState(0);
  const [note, setNote] = useState("");
  const [createdBookingResult, setCreatedBookingResult] = useState<OpsBooking | null>(null);

  // Orders filter & detail modal
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [orderDepFilter, setOrderDepFilter] = useState("all");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payNote, setPayNote] = useState("");
  const [rescheduleDepId, setRescheduleDepId] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ops/workspace");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json: SaleWorkspace = await res.json();
      if (json.user?.role === "leader") {
        router.push("/leader");
        return;
      }
      setData(json);
      const openDeps = json.departures.filter((d) => d.runtimePhase === "upcoming");
      if (openDeps.length && !departureId) setDepartureId(openDeps[0].id);
      if (json.pickupPoints?.length && !pickupPointId) setPickupPointId(json.pickupPoints[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const customerMap = useMemo(() => {
    const m = new Map<string, CrmCustomer>();
    data?.customers.forEach((c) => m.set(c.id, c));
    return m;
  }, [data]);

  const departureMap = useMemo(() => {
    const m = new Map<string, Departure>();
    data?.departures.forEach((d) => m.set(d.id, d));
    return m;
  }, [data]);

  // Recognize returning customer by phone
  const matchedCustomer = useMemo(() => {
    const clean = phone.replace(/[^0-9+]/g, "").trim();
    if (!clean || clean.length < 9 || !data) return null;
    return data.customers.find((c) => c.phone === clean) || null;
  }, [phone, data]);

  useEffect(() => {
    if (matchedCustomer) {
      setFullName(matchedCustomer.fullName);
      setEmail(matchedCustomer.email || "");
      setGender(matchedCustomer.gender);
      setDob(matchedCustomer.dob || "1998-01-01");
      setAddress(matchedCustomer.address || "Hà Nội");
      setIdCardNumber(matchedCustomer.idCardNumber || "");
      setMedalName(matchedCustomer.defaultMedalName || "");
      setEmergencyContactName(matchedCustomer.emergencyContactName || "");
      setEmergencyContactPhone(matchedCustomer.emergencyContactPhone || "");
      setHealthStatus(matchedCustomer.healthStatus || "Khỏe mạnh");
      setDietaryNote(matchedCustomer.dietaryNote || "");
    }
  }, [matchedCustomer]);

  const handleLogout = async () => {
    await fetch("/api/ops/auth", { method: "DELETE" });
    router.push("/login");
  };

  const copyMagicLink = (booking: OpsBooking) => {
    const url = `${window.location.origin}/chuyen-di/${booking.bookingCode}?t=${booking.magicToken}`;
    navigator.clipboard?.writeText(url);
    notify("Đã copy Magic Link tự khai báo & ký E-Waiver để gửi Zalo!");
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const tour = data?.tours.find((t) => t.slug === nlTourSlug);
    const res = await fetch("/api/ops/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: nlName,
        phone: nlPhone,
        tourSlug: nlTourSlug,
        tourName: tour?.name || nlTourSlug,
        preferredDate: nlDate,
        guestCount: nlGuests,
        source: nlSource,
        note: nlNote,
      }),
    });
    if (res.ok) {
      setShowAddLead(false);
      setNlName("");
      setNlPhone("");
      setNlNote("");
      notify("Đã thêm Lead mới vào Pipeline!");
      await load();
    }
  };

  const handleUpdateLead = async (
    leadId: string,
    patch: { status?: LeadStatus; noteContent?: string; lostReason?: string }
  ) => {
    const res = await fetch("/api/ops/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, ...patch }),
    });
    if (res.ok) {
      if (patch.noteContent) {
        setLeadNoteDrafts((prev) => ({ ...prev, [leadId]: "" }));
      }
      notify("Đã cập nhật Lead!");
      await load();
    }
  };

  const convertLeadToBooking = (lead: OpsLead) => {
    setFullName(lead.customerName);
    setPhone(lead.phone);
    const matchedDep = data?.departures.find(
      (d) => d.runtimePhase === "upcoming" && d.tourSlug === lead.tourSlug
    );
    if (matchedDep) setDepartureId(matchedDep.id);
    setTab("new_booking");
    notify(`Đã điền sẵn thông tin từ Lead ${lead.customerName}!`);
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/ops/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureId,
          groupCode,
          fullName,
          phone,
          email,
          gender,
          dob,
          address,
          idCardNumber,
          medalName,
          emergencyContactName,
          emergencyContactPhone,
          healthStatus,
          dietaryNote,
          transportMode,
          pickupPointId,
          discountVnd,
          creditUsedVnd,
          depositVnd: isHoldOnly ? 0 : depositVnd,
          isHoldOnly,
          note,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Không tạo được đơn.");
        return;
      }
      setCreatedBookingResult(json.booking);
      notify(
        `Đã tạo đơn ${json.booking.bookingCode}${json.isReturning ? " (Khách cũ)" : ""}!`
      );
      setPhone("");
      setFullName("");
      setIdCardNumber("");
      setMedalName("");
      setNote("");
      setCreditUsedVnd(0);
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPayment = async (booking: OpsBooking) => {
    if (payAmount <= 0) {
      notify("Nhập số tiền > 0");
      return;
    }
    const res = await fetch("/api/ops/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: booking.id,
        type: booking.paidVnd === 0 ? "deposit" : "balance",
        method: "bank_transfer",
        amountVnd: payAmount,
        note: payNote || "Sale ghi nhận chuyển khoản",
      }),
    });
    if (res.ok) {
      setPayAmount(0);
      setPayNote("");
      notify("Đã ghi nhận thanh toán (chờ Kế toán đối soát)!");
      await load();
    }
  };

  const handleBookingAction = async (
    bookingId: string,
    action: "reschedule" | "cancel_credit" | "cancel_refund"
  ) => {
    const res = await fetch("/api/ops/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId,
        action,
        targetDepartureId: rescheduleDepId,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Thao tác thất bại");
      return;
    }
    notify("Đã cập nhật vòng đời đơn hàng!");
    setSelectedBookingId(null);
    await load();
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-bg">
        <Loader2 className="h-7 w-7 animate-spin text-forest-dark" />
      </div>
    );
  }

  const upcomingDeps = data.departures.filter((d) => d.runtimePhase === "upcoming");
  const activeBookings = data.bookings.filter(
    (b) => b.status !== "cancelled" && b.status !== "rescheduled"
  );
  const totalRevenue = activeBookings.reduce((s, b) => s + b.totalPayableVnd, 0);
  const kpiTarget = data.user.monthlyKpiVnd || 100000000;
  const kpiPct = Math.min(100, Math.round((totalRevenue / kpiTarget) * 100));
  const estCommission = Math.round(totalRevenue * (data.user.commissionRate || 0.04));
  const newLeadsCount = data.leads.filter((l) => l.status === "new").length;
  const holdingBookings = activeBookings.filter((b) => b.status === "hold");
  const missingWaiverBookings = activeBookings.filter((b) => !b.waiverSignedAt);
  const unpaidRemaining = activeBookings.reduce((s, b) => s + b.remainingVnd, 0);

  const selectedDep = departureMap.get(departureId);
  const selectedBooking = selectedBookingId
    ? data.bookings.find((b) => b.id === selectedBookingId) || null
    : null;

  return (
    <div className="min-h-screen bg-stone-bg pb-14">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-forest-dark text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember text-white">
              <Trees className="h-4 w-4" />
            </span>
            <div>
              <p className="font-serif text-base font-bold leading-none">
                Về Rừng · Sale & CSKH
              </p>
              <p className="text-[11px] text-white/70">
                {data.user.fullName} (@{data.user.username}) · HH {Math.round((data.user.commissionRate || 0.04) * 100)}%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(data.user.role === "super_admin" || data.user.role === "admin") && (
              <Link
                href="/admin"
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
              >
                Admin
              </Link>
            )}
            <Link
              href="/"
              className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              Website
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs hover:bg-red-500/80"
            >
              <LogOut className="h-3.5 w-3.5" /> Thoát
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed right-4 top-16 z-50 rounded-2xl bg-forest-dark px-4 py-3 text-sm font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* Scrollable Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
          {[
            { id: "dashboard", label: "KPI & Nhắc việc", icon: LayoutDashboard },
            { id: "leads", label: `Lead Pipeline (${data.leads.length})`, icon: Inbox },
            { id: "new_booking", label: "Lịch trống & Tạo Booking", icon: Plus },
            { id: "my_orders", label: `Đơn của tôi (${data.bookings.length})`, icon: Wallet },
            { id: "my_crm", label: `Khách của tôi (${data.customers.length})`, icon: Users },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === t.id
                  ? "bg-forest-dark text-white"
                  : "border border-stone-border bg-white text-bark hover:border-moss"
              }`}
            >
              <t.icon className="h-4 w-4 text-ember" />
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: DASHBOARD & KPI */}
        {tab === "dashboard" && (
          <div className="mt-5 space-y-6">
            <div className="rounded-3xl bg-gradient-to-br from-forest-dark to-moss p-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ember-light">
                    Tiến độ KPI Doanh số tháng
                  </p>
                  <p className="mt-1 text-3xl font-extrabold">
                    {formatVnd(totalRevenue)}{" "}
                    <span className="text-sm font-normal text-white/75">
                      / {formatVnd(kpiTarget)} ({kpiPct}%)
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-right">
                  <p className="text-[11px] text-white/70">Hoa hồng tạm tính</p>
                  <p className="text-xl font-extrabold text-ember-light">
                    {formatVnd(estCommission)}
                  </p>
                </div>
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-ember" style={{ width: `${kpiPct}%` }} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-stone-border bg-white p-5">
                <p className="text-xs font-bold uppercase text-sage">Lead mới chưa gọi</p>
                <p className="mt-2 text-3xl font-extrabold text-red-600">{newLeadsCount}</p>
                <button
                  onClick={() => setTab("leads")}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-forest-dark hover:underline"
                >
                  Xử lý ngay <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <div className="rounded-3xl border border-stone-border bg-white p-5">
                <p className="text-xs font-bold uppercase text-sage">Giữ chỗ 24h chờ cọc</p>
                <p className="mt-2 text-3xl font-extrabold text-amber-600">
                  {holdingBookings.length}
                </p>
                <p className="mt-1 text-xs text-sage">Nhắc khách CK trước khi hết hạn</p>
              </div>
              <div className="rounded-3xl border border-stone-border bg-white p-5">
                <p className="text-xs font-bold uppercase text-sage">Chưa ký E-Waiver</p>
                <p className="mt-2 text-3xl font-extrabold text-bark">
                  {missingWaiverBookings.length}
                </p>
                <p className="mt-1 text-xs text-sage">Gửi Magic Link Zalo cho khách</p>
              </div>
              <div className="rounded-3xl border border-stone-border bg-white p-5">
                <p className="text-xs font-bold uppercase text-sage">Công nợ khách còn thiếu</p>
                <p className="mt-2 text-2xl font-extrabold text-ember">
                  {formatVnd(unpaidRemaining)}
                </p>
                <p className="mt-1 text-xs text-sage">Trên {activeBookings.length} đơn đang chạy</p>
              </div>
            </div>

            {/* Action items */}
            <div className="rounded-3xl border border-stone-border bg-white p-6">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-bark">
                <AlertTriangle className="h-5 w-5 text-ember" />
                Việc cần nhắc khách ngay hôm nay
              </h3>
              <div className="mt-4 space-y-2.5">
                {missingWaiverBookings.map((b) => {
                  const c = customerMap.get(b.customerId);
                  const d = departureMap.get(b.departureId);
                  return (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/50 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-bark">
                          {c?.fullName} ({c?.phone}) — {b.bookingCode}
                        </p>
                        <p className="text-sage">
                          {d?.tourShortName} ({d?.startDate}) ·{" "}
                          {b.status === "hold" ? "Đang giữ chỗ chưa cọc" : "Chưa ký E-Waiver"}
                        </p>
                      </div>
                      <button
                        onClick={() => copyMagicLink(b)}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-dark px-3 py-1.5 font-bold text-white hover:bg-moss"
                      >
                        <Link2 className="h-3.5 w-3.5" /> Copy Magic Link gửi Zalo
                      </button>
                    </div>
                  );
                })}
                {missingWaiverBookings.length === 0 && (
                  <p className="text-sm text-emerald-700">
                    Tuyệt vời! Tất cả khách của bạn đều đã hoàn tất hồ sơ & ký E-Waiver.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LEAD PIPELINE */}
        {tab === "leads" && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(
                  ["all", "new", "contacted", "considering", "holding", "converted", "lost"] as const
                ).map((st) => (
                  <button
                    key={st}
                    onClick={() => setLeadStatusFilter(st)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      leadStatusFilter === st
                        ? "bg-forest-dark text-white"
                        : "border border-stone-border bg-white text-bark"
                    }`}
                  >
                    {st === "all"
                      ? `Tất cả (${data.leads.length})`
                      : `${LEAD_STATUS_META[st].label} (${data.leads.filter((l) => l.status === st).length})`}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowAddLead((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-ember px-4 py-2 text-xs font-bold text-white hover:bg-ember-dark"
              >
                <Plus className="h-4 w-4" /> Thêm Lead (Zalo / FB)
              </button>
            </div>

            {showAddLead && (
              <form
                onSubmit={handleCreateLead}
                className="rounded-3xl border border-ember/30 bg-white p-5"
              >
                <h4 className="font-serif text-base font-bold text-bark">Thêm khách hỏi tour mới</h4>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    placeholder="Họ tên khách *"
                    value={nlName}
                    onChange={(e) => setNlName(e.target.value)}
                    className="rounded-xl border border-stone-border px-3 py-2 text-sm"
                    required
                  />
                  <input
                    placeholder="Số điện thoại *"
                    value={nlPhone}
                    onChange={(e) => setNlPhone(e.target.value)}
                    className="rounded-xl border border-stone-border px-3 py-2 text-sm"
                    required
                  />
                  <select
                    value={nlTourSlug}
                    onChange={(e) => setNlTourSlug(e.target.value)}
                    className="rounded-xl border border-stone-border px-3 py-2 text-sm"
                  >
                    {data.tours.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={nlSource}
                      onChange={(e) => setNlSource(e.target.value as LeadSource)}
                      className="rounded-xl border border-stone-border px-2 py-2 text-xs"
                    >
                      <option value="zalo">Zalo</option>
                      <option value="facebook">Facebook</option>
                      <option value="web">Website</option>
                      <option value="ctv">CTV</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={nlGuests}
                      onChange={(e) => setNlGuests(Number(e.target.value))}
                      className="rounded-xl border border-stone-border px-2 py-2 text-xs"
                      placeholder="SL khách"
                    />
                  </div>
                  <input
                    type="date"
                    value={nlDate}
                    onChange={(e) => setNlDate(e.target.value)}
                    className="rounded-xl border border-stone-border px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Ghi chú nhu cầu ban đầu..."
                    value={nlNote}
                    onChange={(e) => setNlNote(e.target.value)}
                    className="sm:col-span-2 lg:col-span-3 rounded-xl border border-stone-border px-3 py-2 text-sm"
                  />
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddLead(false)}
                    className="rounded-xl border border-stone-border px-4 py-1.5 text-xs font-semibold"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-forest-dark px-5 py-1.5 text-xs font-bold text-white"
                  >
                    Lưu Lead
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {data.leads
                .filter((l) => leadStatusFilter === "all" || l.status === leadStatusFilter)
                .map((lead) => (
                  <div
                    key={lead.id}
                    className="rounded-3xl border border-stone-border bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${LEAD_STATUS_META[lead.status].cls}`}
                          >
                            {LEAD_STATUS_META[lead.status].label}
                          </span>
                          <span className="rounded-full bg-stone-bg px-2 py-0.5 text-[11px] font-semibold uppercase text-sage">
                            {lead.source}
                          </span>
                        </div>
                        <h4 className="mt-1.5 font-serif text-lg font-bold text-bark">
                          {lead.customerName}
                        </h4>
                        <p className="text-xs text-sage">
                          <a href={`tel:${lead.phone}`} className="font-semibold text-forest-dark underline">
                            {lead.phone}
                          </a>{" "}
                          · Quan tâm: <strong>{lead.tourName || lead.tourSlug}</strong> ({lead.guestCount} khách)
                        </p>
                      </div>
                      <button
                        onClick={() => convertLeadToBooking(lead)}
                        className="rounded-xl bg-ember px-3 py-1.5 text-xs font-bold text-white hover:bg-ember-dark"
                      >
                        Chuyển thành Booking →
                      </button>
                    </div>

                    {/* Change status quickly */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-sage">Chuyển trạng thái:</span>
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          handleUpdateLead(lead.id, { status: e.target.value as LeadStatus })
                        }
                        className="rounded-xl border border-stone-border bg-stone-bg/50 px-2.5 py-1 font-semibold"
                      >
                        {Object.entries(LEAD_STATUS_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                      {lead.nextFollowupAt && (
                        <span className="text-sage">Hẹn gọi: {lead.nextFollowupAt}</span>
                      )}
                    </div>

                    {/* Multi-line consultation notes */}
                    <div className="mt-3 space-y-1.5 rounded-2xl bg-stone-bg/50 p-3 text-xs">
                      {lead.notes.length === 0 ? (
                        <p className="text-sage">Chưa có nhật ký tư vấn.</p>
                      ) : (
                        lead.notes.map((n) => (
                          <div key={n.id} className="border-b border-stone-border/60 pb-1 last:border-0">
                            <span className="font-semibold text-bark">{n.staffName}:</span>{" "}
                            <span>{n.content}</span>
                            <span className="ml-1.5 text-[10px] text-sage">
                              ({new Date(n.createdAt).toLocaleString("vi-VN")})
                            </span>
                          </div>
                        ))
                      )}
                      <div className="mt-2 flex gap-1.5 pt-1">
                        <input
                          value={leadNoteDrafts[lead.id] || ""}
                          onChange={(e) =>
                            setLeadNoteDrafts((p) => ({ ...p, [lead.id]: e.target.value }))
                          }
                          placeholder="Thêm ghi chú cuộc gọi..."
                          className="flex-1 rounded-xl border border-stone-border bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          onClick={() =>
                            handleUpdateLead(lead.id, {
                              noteContent: leadNoteDrafts[lead.id] || "",
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-forest-dark px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" /> Lưu
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TAB 3: SCHEDULE & SMART BOOKING */}
        {tab === "new_booking" && (
          <div className="mt-5 grid gap-6 lg:grid-cols-12">
            {/* Left: Upcoming Departures Availability */}
            <div className="space-y-3 lg:col-span-4">
              <h3 className="font-serif text-lg font-bold text-bark">
                Chuyến sắp khởi hành ({upcomingDeps.length})
              </h3>
              {upcomingDeps.map((d) => {
                const occ = data.occupiedByDep
                  ? data.occupiedByDep[d.id] || 0
                  : data.bookings.filter(
                      (b) => b.departureId === d.id && b.status !== "cancelled"
                    ).length;
                const left = Math.max(0, d.maxGuests - occ);
                const selected = departureId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDepartureId(d.id)}
                    className={`w-full rounded-3xl border p-4 text-left transition ${
                      selected
                        ? "border-forest-dark bg-forest-dark text-white"
                        : "border-stone-border bg-white text-bark hover:border-moss"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className={selected ? "text-ember-light font-bold" : "text-ember font-bold"}>
                        {d.startDate} → {d.endDate}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold ${
                          left <= 2
                            ? "bg-red-500 text-white"
                            : selected
                              ? "bg-white/15 text-white"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        Còn {left}/{d.maxGuests} chỗ
                      </span>
                    </div>
                    <p className="mt-1.5 font-serif text-base font-bold">{d.tourShortName}</p>
                    <p className={`mt-1 text-xs ${selected ? "text-white/75" : "text-sage"}`}>
                      Giá: {formatVnd(d.priceVnd)} · Leader:{" "}
                      {d.leaders.map((l) => l.leaderName).join(", ") || "Đang xếp"}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right: Smart Booking Form */}
            <div className="space-y-4 lg:col-span-8">
              {createdBookingResult && (
                <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4" /> Tạo đơn thành công:{" "}
                        {createdBookingResult.bookingCode}
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        Gửi ngay Magic Link qua Zalo để khách tự điền CCCD/Y tế & ký miễn trừ trách nhiệm!
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyMagicLink(createdBookingResult)}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-dark px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Magic Link
                      </button>
                      <button
                        onClick={() => {
                          setSelectedBookingId(createdBookingResult.id);
                          setTab("my_orders");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-ember px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <QrCode className="h-3.5 w-3.5" /> Mở VietQR
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <form
                onSubmit={handleCreateBooking}
                className="rounded-3xl border border-stone-border bg-white p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-bold text-bark">
                    Tạo Booking — {selectedDep?.tourShortName || "Chọn chuyến"}
                  </h3>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                    <input
                      type="checkbox"
                      checked={isHoldOnly}
                      onChange={(e) => setIsHoldOnly(e.target.checked)}
                    />
                    Chỉ giữ chỗ 24h (chưa cọc)
                  </label>
                </div>

                {matchedCustomer && (
                  <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <Sparkles className="mr-1 inline h-4 w-4 text-emerald-700" />
                    <strong>Khách cũ ({matchedCustomer.tier}):</strong> đã đi{" "}
                    <strong>{matchedCustomer.pastTrips.length} chuyến</strong> · Ví bảo lưu:{" "}
                    <strong>{formatVnd(matchedCustomer.creditBalanceVnd)}</strong> (đã tự động điền sẵn hồ sơ!).
                  </div>
                )}

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-sage">Số điện thoại khách *</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09xxxxxxxx"
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Họ và tên khách *</label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Giới tính & Ngày sinh</label>
                    <div className="mt-1 grid grid-cols-2 gap-1.5">
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as "male" | "female")}
                        className="rounded-xl border border-stone-border px-2.5 py-2 text-sm"
                      >
                        <option value="female">Nữ</option>
                        <option value="male">Nam</option>
                      </select>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="rounded-xl border border-stone-border px-2.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Mã nhóm đi chung (nếu đi theo nhóm)</label>
                    <input
                      value={groupCode}
                      onChange={(e) => setGroupCode(e.target.value)}
                      placeholder="VD: NHOM-HA-01"
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Điểm đón & Hình thức</label>
                    <div className="mt-1 grid grid-cols-2 gap-1.5">
                      <select
                        value={pickupPointId}
                        onChange={(e) => setPickupPointId(e.target.value)}
                        className="rounded-xl border border-stone-border px-2 py-2 text-xs"
                      >
                        {data.pickupPoints.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={transportMode}
                        onChange={(e) =>
                          setTransportMode(e.target.value as "with_group" | "self_travel")
                        }
                        className="rounded-xl border border-stone-border px-2 py-2 text-xs"
                      >
                        <option value="with_group">Đi cùng xe</option>
                        <option value="self_travel">Tự túc</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Tên khắc Huy chương</label>
                    <input
                      value={medalName}
                      onChange={(e) => setMedalName(e.target.value)}
                      placeholder="Để trống nếu khách tự điền qua Magic Link"
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Số CCCD (có thể để khách tự điền)</label>
                    <input
                      value={idCardNumber}
                      onChange={(e) => setIdCardNumber(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Ăn chay / Dị ứng / Y tế</label>
                    <input
                      value={dietaryNote}
                      onChange={(e) => setDietaryNote(e.target.value)}
                      placeholder="VD: Ăn chay, dị ứng hải sản..."
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  {!isHoldOnly && (
                    <div>
                      <label className="text-xs font-semibold text-sage">Tiền cọc đợt này (VNĐ)</label>
                      <input
                        type="number"
                        value={depositVnd}
                        onChange={(e) => setDepositVnd(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm font-bold text-emerald-700"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-sage">Giảm giá (VNĐ)</label>
                      <input
                        type="number"
                        value={discountVnd}
                        onChange={(e) => setDiscountVnd(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">
                        Trừ ví bảo lưu (Tối đa {formatVnd(matchedCustomer?.creditBalanceVnd || 0)})
                      </label>
                      <input
                        type="number"
                        max={matchedCustomer?.creditBalanceVnd || 0}
                        value={creditUsedVnd}
                        onChange={(e) => setCreditUsedVnd(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-sage">Ghi chú đơn hàng</label>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !departureId}
                  className="mt-5 w-full rounded-2xl bg-forest-dark py-3 text-sm font-bold text-white hover:bg-moss disabled:opacity-50"
                >
                  {submitting
                    ? "Đang khóa ghế & tạo đơn..."
                    : isHoldOnly
                      ? "Tạo đơn Giữ chỗ 24h & Sinh Magic Link"
                      : "Chốt Booking & Sinh Magic Link + VietQR"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: MY ORDERS */}
        {tab === "my_orders" && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap gap-3 rounded-2xl border border-stone-border bg-white p-3.5 text-xs">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-sage" />
                <input
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Tìm mã đơn, tên khách, SĐT..."
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/40 py-2 pl-8 pr-3"
                />
              </div>
              <select
                value={orderDepFilter}
                onChange={(e) => setOrderDepFilter(e.target.value)}
                className="rounded-xl border border-stone-border bg-stone-bg/40 px-3 py-2"
              >
                <option value="all">Tất cả chuyến đi</option>
                {data.departures.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.tourShortName} ({d.startDate})
                  </option>
                ))}
              </select>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="rounded-xl border border-stone-border bg-stone-bg/40 px-3 py-2"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="hold">Giữ chỗ 24h</option>
                <option value="deposited">Đã cọc</option>
                <option value="paid_full">Đóng đủ</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-stone-border bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-bg text-sage">
                  <tr>
                    <th className="px-4 py-3">Mã đơn / Khách</th>
                    <th className="px-4 py-3">Chuyến đi</th>
                    <th className="px-4 py-3">Thanh toán</th>
                    <th className="px-4 py-3">Hồ sơ E-Waiver</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border">
                  {data.bookings
                    .filter((b) => {
                      const c = customerMap.get(b.customerId);
                      const q = orderQuery.trim().toLowerCase();
                      if (
                        q &&
                        !b.bookingCode.toLowerCase().includes(q) &&
                        !(c?.fullName || "").toLowerCase().includes(q) &&
                        !(c?.phone || "").includes(q)
                      ) {
                        return false;
                      }
                      if (orderDepFilter !== "all" && b.departureId !== orderDepFilter) return false;
                      if (orderStatusFilter !== "all" && b.status !== orderStatusFilter) return false;
                      return true;
                    })
                    .map((b) => {
                      const c = customerMap.get(b.customerId);
                      const d = departureMap.get(b.departureId);
                      return (
                        <tr key={b.id} className="hover:bg-stone-bg/30">
                          <td className="px-4 py-3">
                            <p className="font-bold text-bark">
                              {b.bookingCode} · {c?.fullName}
                            </p>
                            <p className="text-sage">
                              {c?.phone} {b.groupCode ? `· Nhóm ${b.groupCode}` : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-bark">{d?.tourShortName}</p>
                            <p className="text-sage">
                              {d?.startDate} · Đón: {b.pickupPointName}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-emerald-700">Đã trả: {formatVnd(b.paidVnd)}</p>
                            {b.remainingVnd > 0 && (
                              <p className="font-bold text-ember">
                                Còn thiếu: {formatVnd(b.remainingVnd)}
                              </p>
                            )}
                            <span className="mt-0.5 inline-block rounded bg-stone-bg px-1.5 py-0.5 text-[10px] font-bold uppercase text-sage">
                              {b.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {b.waiverSignedAt ? (
                              <span className="font-semibold text-emerald-700">✓ Đã ký E-Waiver</span>
                            ) : (
                              <button
                                onClick={() => copyMagicLink(b)}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 font-bold text-amber-900"
                              >
                                <Link2 className="h-3 w-3" /> Copy Link ký
                              </button>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedBookingId(b.id);
                                setPayAmount(b.remainingVnd);
                                setRescheduleDepId(upcomingDeps[0]?.id || "");
                              }}
                              className="rounded-full bg-forest-dark px-3 py-1.5 font-bold text-white hover:bg-moss"
                            >
                              Xử lý / QR
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: MY CRM */}
        {tab === "my_crm" && (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.customers.map((c) => (
              <div key={c.id} className="rounded-3xl border border-stone-border bg-white p-5 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-serif text-base font-bold text-bark">{c.fullName}</p>
                    <p className="text-sage">
                      {c.phone} · SN: {c.dob || "—"}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                    {c.tier}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.pastTrips.map((t, i) => (
                    <span key={i} className="rounded bg-stone-bg px-2 py-0.5 text-[11px]">
                      {t.tourName.split("—")[0]} ({t.date})
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex justify-between border-t border-stone-border pt-2.5">
                  <span>
                    Chi tiêu: <strong className="text-forest-dark">{formatVnd(c.totalSpentVnd)}</strong>
                  </span>
                  {c.creditBalanceVnd > 0 && (
                    <span className="font-bold text-ember">
                      Ví bảo lưu: {formatVnd(c.creditBalanceVnd)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BOOKING LIFECYCLE & VIETQR MODAL */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-border pb-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-bark">
                  Đơn {selectedBooking.bookingCode} —{" "}
                  {customerMap.get(selectedBooking.customerId)?.fullName}
                </h3>
                <p className="text-xs text-sage">
                  {departureMap.get(selectedBooking.departureId)?.tourName} (
                  {departureMap.get(selectedBooking.departureId)?.startDate})
                </p>
              </div>
              <button
                onClick={() => setSelectedBookingId(null)}
                className="rounded-full bg-stone-bg p-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {/* VietQR Box */}
              <div className="rounded-2xl border border-stone-border bg-stone-bg/40 p-4 text-center">
                <p className="text-xs font-bold text-forest-dark">
                  Mã VietQR thanh toán ({formatVnd(selectedBooking.remainingVnd || selectedBooking.totalPayableVnd)})
                </p>
                <img
                  src={buildVietQrUrl(
                    data.vietQrConfig,
                    selectedBooking.remainingVnd || selectedBooking.totalPayableVnd,
                    `${selectedBooking.bookingCode} ${customerMap.get(selectedBooking.customerId)?.fullName || ""}`
                  )}
                  alt="VietQR"
                  className="mx-auto mt-2 h-48 w-48 rounded-xl border border-stone-border bg-white object-contain"
                />
                <button
                  onClick={() => copyMagicLink(selectedBooking)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest-dark py-2 text-xs font-bold text-white"
                >
                  <Link2 className="h-3.5 w-3.5" /> Copy Magic Link tự khai báo
                </button>
              </div>

              {/* Payment & Lifecycle Actions */}
              <div className="space-y-4 text-xs">
                <div className="rounded-2xl border border-stone-border p-3.5">
                  <p className="font-bold text-bark flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-ember" /> Bổ sung thanh toán
                  </p>
                  <input
                    type="number"
                    value={payAmount || ""}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    placeholder="Số tiền khách vừa CK"
                    className="mt-2 w-full rounded-xl border border-stone-border px-3 py-2"
                  />
                  <input
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Ghi chú (VD: CK đợt 2 MB Bank)"
                    className="mt-2 w-full rounded-xl border border-stone-border px-3 py-2"
                  />
                  <button
                    onClick={() => handleRecordPayment(selectedBooking)}
                    className="mt-2 w-full rounded-xl bg-emerald-700 py-2 font-bold text-white hover:bg-emerald-800"
                  >
                    Ghi nhận đã thu tiền
                  </button>
                </div>

                {selectedBooking.status !== "cancelled" && (
                  <>
                    <div className="rounded-2xl border border-stone-border p-3.5">
                      <p className="font-bold text-bark flex items-center gap-1.5">
                        <RefreshCw className="h-4 w-4 text-ember" /> Đổi sang chuyến khác
                      </p>
                      <select
                        value={rescheduleDepId}
                        onChange={(e) => setRescheduleDepId(e.target.value)}
                        className="mt-2 w-full rounded-xl border border-stone-border px-2.5 py-2"
                      >
                        {upcomingDeps
                          .filter((d) => d.id !== selectedBooking.departureId)
                          .map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.tourShortName} ({d.startDate})
                            </option>
                          ))}
                      </select>
                      <button
                        onClick={() => handleBookingAction(selectedBooking.id, "reschedule")}
                        className="mt-2 w-full rounded-xl bg-forest-dark py-2 font-bold text-white"
                      >
                        Xác nhận đổi lịch
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleBookingAction(selectedBooking.id, "cancel_credit")}
                        className="rounded-xl border border-amber-300 bg-amber-50 py-2 font-bold text-amber-900"
                      >
                        Hủy & Bảo lưu cọc
                      </button>
                      <button
                        onClick={() => handleBookingAction(selectedBooking.id, "cancel_refund")}
                        className="rounded-xl border border-red-200 bg-red-50 py-2 font-bold text-red-700"
                      >
                        Hủy & Xin hoàn tiền
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
