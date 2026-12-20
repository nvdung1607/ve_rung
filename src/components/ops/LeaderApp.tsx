"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Bell,
  Bus,
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  ExternalLink,
  HeartPulse,
  History,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type {
  CheckinStatus,
  CrmCustomer,
  Departure,
  OpsBooking,
  PickupPoint,
  PublicStaffUser,
} from "@/types/ops";
import { formatVnd } from "@/lib/utils";

type LeaderView = "home" | "checkin" | "sales" | "salary" | "trip_detail";

interface WorkspaceData {
  user: PublicStaffUser;
  users: PublicStaffUser[];
  pickupPoints: PickupPoint[];
  customers: CrmCustomer[];
  departures: Departure[];
  bookings: OpsBooking[];
}

export function LeaderApp() {
  const router = useRouter();
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<LeaderView>("home");
  const [selectedDepId, setSelectedDepId] = useState<string>("");

  // Trip detail states
  const [showDetails, setShowDetails] = useState(false);
  const [expandGroup, setExpandGroup] = useState(false);
  const [qrZoomUrl, setQrZoomUrl] = useState<string | null>(null);
  const [multiSelect, setMultiSelect] = useState(false);
  const [selectedBookingIds, setSelectedBookingIds] = useState<string[]>([]);

  // Check-in filters
  const [checkinDepFilter, setCheckinDepFilter] = useState("all");
  const [checkinPickupFilter, setCheckinPickupFilter] = useState("all");
  const [checkinQuery, setCheckinQuery] = useState("");

  // Sales (Chốt khách) states
  const [salesTab, setSalesTab] = useState<"schedule" | "ctv">("schedule");
  const [ctvSubTab, setCtvSubTab] = useState<"deposited" | "completed">("deposited");
  const [tourChip, setTourChip] = useState("all");

  // Salary month
  const [monthKey, setMonthKey] = useState(() => new Date().toISOString().slice(0, 7));

  // Change password modal
  const [pwModal, setPwModal] = useState(false);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [toast, setToast] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ops/workspace");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json = await res.json();
      if (json.user?.role === "sale") {
        router.push("/sale");
        return;
      }
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await fetch("/api/ops/auth", { method: "DELETE" });
    router.push("/login");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ops/auth", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Đổi mật khẩu thất bại");
    } else {
      notify("Đổi mật khẩu thành công!");
      setPwModal(false);
      setOldPw("");
      setNewPw("");
    }
  };

  const handleCheckin = async (bookingId: string, status: CheckinStatus) => {
    const res = await fetch("/api/ops/checkins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    if (res.ok) {
      notify(
        status === "boarded"
          ? "Đã điểm danh: Lên xe"
          : status === "late"
          ? "Đánh dấu: Đang tới"
          : status === "no_show"
          ? "Đánh dấu: Vắng mặt"
          : "Đã đặt lại trạng thái"
      );
      await loadWorkspace();
    }
  };

  const handleMarkPaid = async (bookingIds: string[]) => {
    const res = await fetch("/api/ops/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingIds, markPaidFull: true }),
    });
    if (res.ok) {
      notify(`Đã xác nhận thu đủ cho ${bookingIds.length} khách!`);
      setSelectedBookingIds([]);
      setMultiSelect(false);
      await loadWorkspace();
    }
  };

  const customerMap = useMemo(() => {
    const map = new Map<string, CrmCustomer>();
    for (const c of data?.customers || []) map.set(c.id, c);
    return map;
  }, [data]);

  const myDepartures = useMemo(() => {
    if (!data) return [];
    if (data.user.role === "super_admin" || data.user.role === "admin") {
      return data.departures;
    }
    return data.departures.filter((d) =>
      d.leaders.some((l) => l.leaderId === data.user.id)
    );
  }, [data]);

  const activeDep = useMemo(
    () => data?.departures.find((d) => d.id === selectedDepId) || myDepartures[0],
    [data, selectedDepId, myDepartures]
  );

  const upcomingBirthdays = useMemo(() => {
    if (!data) return [];
    const curMonth = new Date().getMonth() + 1;
    const nextMonth = curMonth === 12 ? 1 : curMonth + 1;
    return data.users
      .filter((u) => {
        const m = Number((u.birthday || "").split("-")[1]);
        return m === curMonth || m === nextMonth;
      })
      .sort((a, b) => a.birthday.slice(5).localeCompare(b.birthday.slice(5)));
  }, [data]);

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-bg">
        <Loader2 className="h-8 w-8 animate-spin text-ember" />
      </div>
    );
  }

  const isAdminViewer = data.user.role === "super_admin" || data.user.role === "admin";

  // ==================== VIEW 1: LEADER HOME ====================
  const renderHome = () => (
    <div className="pb-14">
      <div className="relative overflow-hidden bg-gradient-to-b from-forest-dark via-forest-mid to-forest-dark text-white">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
                Xin chào, {data.user.fullName}
              </p>
              <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">Tour phụ trách</h1>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
                {myDepartures.length} tour
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isAdminViewer && (
                <Link
                  href="/admin"
                  className="rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:border-ember"
                >
                  Về Admin
                </Link>
              )}
              <button
                onClick={() => notify("Không có thông báo mới.")}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Thông báo"
              >
                <Bell className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPwModal(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Đổi mật khẩu"
              >
                <KeyRound className="h-4 w-4" />
              </button>
              <button
                onClick={handleLogout}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-red-500/80"
                aria-label="Đăng xuất"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-10 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Top 3 Quick Action Cards: 1-col on mobile, 3-col on desktop */}
        <div className="grid gap-3.5 md:grid-cols-3">
          <button
            onClick={() => setView("checkin")}
            className="flex w-full items-center justify-between rounded-3xl bg-ember p-5 text-left text-white shadow-lg transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
                <UserCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold">Chế độ điểm danh</p>
                <p className="text-xs text-white/90">Điểm danh khách của mọi đoàn</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0" />
          </button>

          <button
            onClick={() => setView("sales")}
            className="flex w-full items-center justify-between rounded-3xl border border-stone-border bg-white p-5 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:border-ember/50"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ember/10 text-ember">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-forest-dark">Chốt khách</p>
                <p className="text-xs text-sage">Lịch tour và đơn CTV</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-sage" />
          </button>

          <button
            onClick={() => setView("salary")}
            className="flex w-full items-center justify-between rounded-3xl border border-stone-border bg-white p-5 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:border-ember/50"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ember/10 text-ember">
                <History className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-forest-dark">Lịch sử & Lương</p>
                <p className="text-xs text-sage">Tour đã dẫn theo tháng</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-sage" />
          </button>
        </div>

        {/* Main 2-column layout on desktop: Tours (8 cols) + Birthdays (4 cols) */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {myDepartures.map((dep) => {
              const guestCount = data.bookings.filter((b) => b.departureId === dep.id).length;
              return (
                <div
                  key={dep.id}
                  onClick={() => {
                    setSelectedDepId(dep.id);
                    setView("trip_detail");
                  }}
                  className="cursor-pointer overflow-hidden rounded-3xl border border-stone-border bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="relative h-44 bg-forest-dark">
                    <img
                      src={dep.coverImage}
                      alt={dep.tourName}
                      className="h-full w-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <span
                      className={`absolute right-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-semibold text-white ${
                        dep.settlementStatus === "settled"
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                      }`}
                    >
                      {dep.settlementStatus === "settled" ? "✓ Đã tất toán" : "Đang mở / Sắp đi"}
                    </span>
                    <h2 className="absolute bottom-3.5 left-4 font-serif text-2xl font-bold text-white">
                      {dep.tourName}
                    </h2>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3.5">
                    <div className="flex items-center gap-4 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-forest-dark">
                        <Calendar className="h-4 w-4 text-ember" />
                        {dep.startDate.split("-").reverse().join("/")}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-forest-dark">
                        <Users className="h-4 w-4 text-ember" />
                        {guestCount}/{dep.maxGuests} khách
                      </span>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-dark text-white">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sinh nhật sắp tới */}
          <div className="h-fit rounded-3xl border border-stone-border bg-white p-5 shadow-sm lg:col-span-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-ember/10 text-ember">
              <Cake className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-forest-dark">
                Sinh nhật sắp tới
              </h3>
              <p className="text-xs text-sage">
                Nhân sự có sinh nhật trong tháng này và tháng sau
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {upcomingBirthdays.map((u) => {
              const [, m, d] = u.birthday.split("-");
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-2xl border border-stone-border/70 bg-stone-bg/50 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-ember text-white">
                      <span className="font-mono text-sm font-bold leading-none">{d}</span>
                      <span className="text-[10px]">TH {m}</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-forest-dark">{u.fullName}</p>
                      <p className="text-xs text-sage">
                        {u.role.toUpperCase()} · {u.gender === "female" ? "Nữ" : "Nam"} ·{" "}
                        {u.birthday.split("-").reverse().join("/")}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`tel:${u.phone}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-ember/30 bg-white text-ember"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                </div>
              );
            })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ==================== VIEW 2: CHẾ ĐỘ ĐIỂM DANH (MỌI ĐOÀN) ====================
  const renderCheckin = () => {
    const activeDepartures = data.departures.filter((d) => d.status !== "cancelled");
    const filteredBookings = data.bookings.filter((b) => {
      if (checkinDepFilter !== "all" && b.departureId !== checkinDepFilter) return false;
      if (checkinPickupFilter !== "all" && b.pickupPointId !== checkinPickupFilter) return false;
      if (checkinQuery.trim()) {
        const cus = customerMap.get(b.customerId);
        const q = checkinQuery.toLowerCase();
        if (
          !cus?.fullName.toLowerCase().includes(q) &&
          !cus?.phone.includes(q) &&
          !b.bookingCode.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    const boardedCount = filteredBookings.filter((b) => b.checkinStatus === "boarded").length;

    return (
      <div className="pb-14">
        <div className="bg-forest-dark text-white">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setView("home")}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20"
              >
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </button>
              <button
                onClick={loadWorkspace}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-amber-300">
              Điểm danh mọi đoàn
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
              Điểm danh tại điểm đón
            </h1>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono">
                {activeDepartures.length} đoàn đang mở
              </span>
              <span className="rounded-full bg-emerald-500/25 px-3 py-1 font-mono font-bold text-emerald-300">
                Đã lên xe: {boardedCount}/{filteredBookings.length}
              </span>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6 lg:px-8">
          {/* Filters */}
          <div className="grid gap-3 rounded-3xl border border-stone-border bg-white p-4 md:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
              <input
                value={checkinQuery}
                onChange={(e) => setCheckinQuery(e.target.value)}
                placeholder="Tìm tên khách hoặc 3 số cuối SĐT..."
                className="w-full rounded-xl border border-stone-border bg-stone-bg/60 py-2.5 pl-9 pr-3 text-sm outline-none"
              />
            </div>
            <select
              value={checkinDepFilter}
              onChange={(e) => setCheckinDepFilter(e.target.value)}
              className="rounded-xl border border-stone-border bg-stone-bg/60 px-3 py-2.5 text-sm font-semibold"
            >
              <option value="all">Tất cả các đoàn</option>
              {activeDepartures.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.tourName} ({d.startDate.slice(5)})
                </option>
              ))}
            </select>
            <select
              value={checkinPickupFilter}
              onChange={(e) => setCheckinPickupFilter(e.target.value)}
              className="rounded-xl border border-stone-border bg-stone-bg/60 px-3 py-2.5 text-sm font-semibold"
            >
              <option value="all">Mọi điểm đón</option>
              {data.pickupPoints.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.defaultTime})
                </option>
              ))}
            </select>
          </div>

          {/* Guest Check-in Cards: 1-col mobile, 2-col tablet, 3-col desktop */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBookings.map((bk) => {
            const cus = customerMap.get(bk.customerId);
            const dep = data.departures.find((d) => d.id === bk.departureId);
            return (
              <div
                key={bk.id}
                className={`rounded-3xl border p-4 shadow-sm ${
                  bk.checkinStatus === "boarded"
                    ? "border-emerald-300 bg-emerald-50/70"
                    : bk.checkinStatus === "late"
                    ? "border-amber-300 bg-amber-50/70"
                    : bk.checkinStatus === "no_show"
                    ? "border-red-300 bg-red-50/70"
                    : "border-stone-border bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-forest-dark px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                        {dep?.tourShortName}
                      </span>
                      <span className="font-mono text-xs text-sage">{bk.bookingCode}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-forest-dark">
                      {cus?.fullName}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-sage">
                      <MapPin className="h-3.5 w-3.5 text-ember" />
                      {bk.pickupPointName}
                    </p>
                    {bk.remainingVnd > 0 && (
                      <p className="mt-1 font-mono text-xs font-bold text-ember">
                        Còn thiếu: {formatVnd(bk.remainingVnd)}
                      </p>
                    )}
                    {bk.checkedByLeaderName && (
                      <p className="mt-1 text-[11px] text-emerald-700">
                        Điểm danh bởi {bk.checkedByLeaderName}
                      </p>
                    )}
                  </div>
                  <a
                    href={`tel:${cus?.phone}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ember/40 bg-white text-ember"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleCheckin(bk.id, "boarded")}
                    className={`rounded-xl py-2 text-xs font-bold ${
                      bk.checkinStatus === "boarded"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    ✓ Đã lên xe
                  </button>
                  <button
                    onClick={() => handleCheckin(bk.id, "late")}
                    className={`rounded-xl py-2 text-xs font-bold ${
                      bk.checkinStatus === "late"
                        ? "bg-amber-500 text-white"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    Đang tới
                  </button>
                  <button
                    onClick={() => handleCheckin(bk.id, "no_show")}
                    className={`rounded-xl py-2 text-xs font-bold ${
                      bk.checkinStatus === "no_show"
                        ? "bg-red-600 text-white"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    Vắng mặt
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    );
  };

  // ==================== VIEW 3: CHI TIẾT ĐOÀN (KY QUAN SAN) ====================
  const renderTripDetail = () => {
    if (!activeDep) return null;
    const depBookings = data.bookings.filter((b) => b.departureId === activeDep.id);
    const paidCount = depBookings.filter((b) => b.paymentStatus === "paid_full").length;
    const totalCollected = depBookings.reduce((s, b) => s + b.collectedByLeaderVnd, 0);
    const maleCount = depBookings.filter(
      (b) => customerMap.get(b.customerId)?.gender === "male"
    ).length;
    const femaleCount = depBookings.length - maleCount;

    // Customers with birthday within ±10 days of departure date
    const depMonth = Number(activeDep.startDate.split("-")[1]);
    const nearBirthdays = depBookings
      .map((b) => customerMap.get(b.customerId))
      .filter((c): c is CrmCustomer => {
        if (!c?.dob) return false;
        const m = Number(c.dob.split("-")[1]);
        return m === depMonth;
      });

    return (
      <div className="pb-20">
        {/* Dark Header */}
        <div className="bg-forest-dark text-white">
          <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setView("home")}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-serif text-xl font-bold">{activeDep.tourName}</h1>
                <p className="text-xs text-stone-bg/70">{depBookings.length} khách</p>
              </div>
            </div>
            <button
              onClick={() => {
                setMultiSelect((v) => !v);
                setSelectedBookingIds([]);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                multiSelect
                  ? "border-ember bg-ember text-white"
                  : "border-white/20 bg-white/10 text-white"
              }`}
            >
              {multiSelect ? "Xong" : "Chọn nhiều"}
            </button>
          </div>

          {/* Payment progress bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-stone-bg/80">ĐÃ HOÀN TẤT THANH TOÁN</span>
              <span className="font-mono text-amber-300">
                {paidCount}/{depBookings.length}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                style={{
                  width: `${
                    depBookings.length ? (paidCount / depBookings.length) * 100 : 0
                  }%`,
                }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-ember"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={showDetails}
                onChange={(e) => setShowDetails(e.target.checked)}
                className="h-4 w-4 accent-ember"
              />
              Hiện chi tiết
            </label>
            <span className="rounded-full bg-white/10 px-4 py-1.5 font-mono text-sm font-bold text-amber-300">
              TỔNG THU {formatVnd(totalCollected)}
            </span>
          </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6 lg:px-8">
          {/* Đoàn của bạn (Expandable QR Zalo + Leaders) */}
          <div className="rounded-3xl border border-stone-border bg-white p-4 shadow-sm">
            <button
              onClick={() => setExpandGroup((v) => !v)}
              className="flex w-full items-center justify-between"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-forest-dark">Đoàn của bạn</p>
                  <p className="text-xs text-sage">
                    Nhóm Zalo · {activeDep.leaders.length} leader đi cùng
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ember">
                {expandGroup ? "Thu gọn" : "Xem"}
                {expandGroup ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            {expandGroup && (
              <div className="mt-4 space-y-4 border-t border-stone-border pt-4">
                {/* Zalo QR Box */}
                <div className="flex items-center gap-4 rounded-2xl bg-stone-bg/70 p-3.5">
                  <button
                    onClick={() => setQrZoomUrl(activeDep.zaloGroupUrl)}
                    className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-stone-border bg-white text-forest-dark shadow-sm"
                  >
                    <QrCode className="h-12 w-12 text-forest-dark" />
                    <span className="mt-1 text-[10px] font-semibold text-ember">Phóng to QR</span>
                  </button>
                  <div className="flex-1">
                    <p className="font-mono text-xs font-bold uppercase text-forest-dark">
                      Nhóm Zalo của đoàn
                    </p>
                    <p className="mt-0.5 text-xs text-sage">
                      Bấm vào nhóm hoặc đưa mã QR cho khách quét.
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <a
                        href={activeDep.zaloGroupUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#0068FF] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Vào nhóm
                      </a>
                      <button
                        onClick={async () => {
                          await navigator.clipboard.writeText(activeDep.zaloGroupUrl);
                          notify("Đã copy link nhóm Zalo!");
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-stone-border bg-white px-3 py-1.5 text-xs font-semibold text-bark"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy link
                      </button>
                    </div>
                  </div>
                </div>

                {/* Co-leaders */}
                <div>
                  <p className="font-mono text-xs font-bold uppercase text-sage">
                    Leader đi cùng ({activeDep.leaders.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {activeDep.leaders.map((l) => (
                      <div
                        key={l.leaderId}
                        className="flex items-center justify-between rounded-2xl border border-stone-border p-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-forest-dark">{l.leaderName}</p>
                          <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            {l.tripRole === "main" ? "👑 Leader chính" : "🛡 Sup (Leader phụ)"}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <a
                            href={`tel:${l.leaderPhone}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"
                          >
                            <Phone className="h-4 w-4" />
                          </a>
                          <a
                            href={`https://zalo.me/${l.leaderPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full bg-sky-50 px-3 py-2 text-xs font-bold text-[#0068FF]"
                          >
                            Zalo
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Gender Summary Pills */}
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-stone-border bg-white px-4 py-1.5 text-sm font-bold text-forest-dark">
              {depBookings.length} khách
            </span>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-4 py-1.5 text-sm font-bold text-sky-700">
              Nam {maleCount}
            </span>
            <span className="rounded-full border border-pink-200 bg-pink-50 px-4 py-1.5 text-sm font-bold text-pink-700">
              Nữ {femaleCount}
            </span>
          </div>

          {/* Near-trip Birthdays Alert */}
          {nearBirthdays.length > 0 && (
            <div className="rounded-3xl border border-ember/25 bg-ember/5 p-4">
              <p className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-ember">
                <Cake className="h-4 w-4" />
                Sinh nhật gần chuyến đi
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {nearBirthdays.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-forest-dark shadow-sm"
                  >
                    {c.fullName} ·{" "}
                    <span className="font-mono text-ember">
                      {c.dob.split("-").reverse().join("/")}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Guest List: 1-col mobile, 2-col desktop */}
          <div className="grid gap-4 md:grid-cols-2">
            {depBookings.map((bk, idx) => {
              const cus = customerMap.get(bk.customerId);
              const isPaid = bk.paymentStatus === "paid_full";
              const isSelected = selectedBookingIds.includes(bk.id);

              return (
                <div
                  key={bk.id}
                  className={`rounded-3xl border p-4 shadow-sm ${
                    isPaid
                      ? "border-emerald-300 bg-emerald-50/60"
                      : "border-stone-border bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => {
                          if (multiSelect) {
                            setSelectedBookingIds((prev) =>
                              prev.includes(bk.id)
                                ? prev.filter((x) => x !== bk.id)
                                : [...prev, bk.id]
                            );
                          } else if (!isPaid) {
                            handleMarkPaid([bk.id]);
                          }
                        }}
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                          multiSelect
                            ? isSelected
                              ? "bg-ember text-white"
                              : "border-2 border-stone-border bg-white"
                            : isPaid
                            ? "bg-emerald-500 text-white"
                            : "border-2 border-amber-400 bg-amber-50 text-amber-700"
                        }`}
                      >
                        <Check className="h-5 w-5" />
                      </button>

                      <div>
                        <p className="text-base font-bold text-forest-dark">
                          <span className="mr-1 font-mono text-xs text-sage">#{idx + 1}</span>
                          {cus?.fullName}
                        </p>
                        <p className="mt-0.5 text-xs text-sage">
                          Sinh {cus?.dob?.slice(0, 4)} ·{" "}
                          <span
                            className={
                              isPaid ? "font-bold text-emerald-700" : "font-bold text-amber-700"
                            }
                          >
                            {isPaid ? "✓ Đã thanh toán" : `Còn thiếu ${formatVnd(bk.remainingVnd)}`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <a
                      href={`tel:${cus?.phone}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ember/30 bg-white text-ember"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  </div>

                  {/* Badges row */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      <Award className="h-3.5 w-3.5 text-amber-600" />
                      {bk.medalName}
                    </span>
                    {bk.discountVnd > 0 && (
                      <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700">
                        ↓ Giảm {formatVnd(bk.discountVnd)}
                      </span>
                    )}
                  </div>

                  {cus && cus.pastTrips.length > 0 && (
                    <p className="mt-2 text-xs text-sage">
                      Đã đi:{" "}
                      {cus.pastTrips.map((pt, pIdx) => (
                        <span
                          key={pIdx}
                          className="mr-1.5 inline-block rounded-full bg-purple-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-purple-800"
                        >
                          {pt.tourName} - {pt.date}
                        </span>
                      ))}
                    </p>
                  )}

                  {/* Expanded Details when Hiện chi tiết is ON */}
                  {showDetails && cus && (
                    <div className="mt-4 space-y-2.5 border-t border-stone-border/70 pt-3.5">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-2xl border border-stone-border bg-white p-2.5 text-center">
                          <p className="text-[10px] font-bold uppercase text-sage">Đã cọc</p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-forest-dark">
                            {formatVnd(bk.depositVnd)}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-2.5 text-center">
                          <p className="text-[10px] font-bold uppercase text-emerald-700">Quỹ</p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-emerald-700">
                            {formatVnd(bk.fundContributionVnd)}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-stone-border bg-white p-2.5 text-center">
                          <p className="text-[10px] font-bold uppercase text-sage">Còn thiếu</p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-ember">
                            {formatVnd(bk.remainingVnd)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl bg-stone-bg px-3 py-2 text-xs font-semibold text-forest-dark">
                        <Bus className="h-4 w-4 text-ember" />
                        {bk.transportMode === "with_group"
                          ? `Đi cùng đoàn · ${bk.pickupPointName}`
                          : "Tự túc di chuyển"}
                      </div>

                      <p className="flex items-center gap-1.5 text-xs text-sage">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-moss" />
                        {cus.address}
                      </p>

                      {/* Y TẾ & LIÊN HỆ KHẨN */}
                      <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white">
                        <div className="flex items-center gap-1.5 bg-sky-50 px-3.5 py-2 font-mono text-[11px] font-bold uppercase text-sky-900">
                          <HeartPulse className="h-3.5 w-3.5 text-sky-600" />
                          Y tế & Liên hệ khẩn
                        </div>
                        <div className="space-y-1.5 p-3.5 text-xs">
                          <p>
                            <span className="text-sage">Giới tính: </span>
                            <strong className="text-forest-dark">
                              {cus.gender === "female" ? "Nữ" : "Nam"}
                            </strong>
                          </p>
                          <p>
                            <span className="text-sage">Liên hệ khẩn: </span>
                            <strong className="text-forest-dark">
                              {cus.emergencyContactName || "Chưa nhập"}
                            </strong>{" "}
                            {cus.emergencyContactPhone && (
                              <a
                                href={`tel:${cus.emergencyContactPhone}`}
                                className="font-mono font-bold text-sky-700 underline"
                              >
                                {cus.emergencyContactPhone}
                              </a>
                            )}
                          </p>
                          <p>
                            <span className="text-sage">Thể trạng: </span>
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                              {cus.healthStatus}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bulk action bar when Chọn nhiều is active */}
        {multiSelect && selectedBookingIds.length > 0 && (
          <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto flex max-w-md items-center justify-between rounded-2xl bg-forest-dark p-3.5 text-white shadow-2xl">
            <span className="text-xs font-bold">
              Đã chọn {selectedBookingIds.length} khách
            </span>
            <button
              onClick={() => handleMarkPaid(selectedBookingIds)}
              className="rounded-full bg-ember px-4 py-2 text-xs font-bold text-white"
            >
              Xác nhận đã thu đủ
            </button>
          </div>
        )}
      </div>
    );
  };

  // ==================== VIEW 4: CHỐT KHÁCH (LỊCH TOUR + ĐƠN CTV) ====================
  const renderSales = () => {
    const myCtvBookings = data.bookings.filter((b) => b.saleId === data.user.id);
    const filteredDeps =
      tourChip === "all"
        ? data.departures
        : data.departures.filter((d) => d.tourName === tourChip);

    return (
      <div className="relative min-h-screen pb-14">
        {/* Anti-leak diagonal watermark */}
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-wrap items-center justify-center gap-16 overflow-hidden opacity-[0.06] select-none">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="-rotate-25 font-serif text-2xl font-bold text-forest-dark">
              {data.user.fullName}
            </span>
          ))}
        </div>

        <div className="bg-forest-dark text-white">
          <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 lg:px-8">
            <button
              onClick={() => setView("home")}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              Tour phụ trách
            </button>
            <h1 className="mt-3 font-serif text-3xl font-bold">Chốt khách</h1>

            <div className="mt-4 inline-flex rounded-full bg-white/10 p-1">
              <button
                onClick={() => setSalesTab("schedule")}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  salesTab === "schedule" ? "bg-white text-forest-dark" : "text-white/80"
                }`}
              >
                Lịch tour
              </button>
              <button
                onClick={() => setSalesTab("ctv")}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  salesTab === "ctv" ? "bg-white text-forest-dark" : "text-white/80"
                }`}
              >
                Đơn CTV ({myCtvBookings.length})
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-20 mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
          {salesTab === "schedule" ? (
            <div className="space-y-4">
              <div className="rounded-3xl border border-stone-border bg-white p-4">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setTourChip("all")}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      tourChip === "all"
                        ? "bg-ember text-white"
                        : "bg-stone-bg text-forest-dark"
                    }`}
                  >
                    Tất cả
                  </button>
                  {Array.from(new Set(data.departures.map((d) => d.tourName))).map((name) => (
                    <button
                      key={name}
                      onClick={() => setTourChip(name)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        tourChip === name
                          ? "bg-ember text-white"
                          : "bg-stone-bg text-forest-dark"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-sage">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Còn chỗ
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Sắp đầy (≥80%)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Đầy / hủy
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {filteredDeps.map((dep) => {
                  const count = data.bookings.filter((b) => b.departureId === dep.id).length;
                  const pct = Math.min(100, Math.round((count / dep.maxGuests) * 100));
                  const barColor =
                    pct >= 100
                      ? "bg-rose-500"
                      : pct >= 80
                      ? "bg-amber-500"
                      : "bg-emerald-500";
                  return (
                    <div
                      key={dep.id}
                      className="rounded-3xl border border-stone-border bg-white p-3.5 shadow-sm"
                    >
                      <p className="font-mono text-xs font-bold text-ember">
                        {dep.startDate.split("-").reverse().join("/")}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-forest-dark">
                          {dep.tourShortName}
                        </span>
                        <span className="rounded-full bg-stone-bg px-2 py-0.5 font-mono text-[11px] font-bold">
                          {count}/{dep.maxGuests}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-bg">
                        <div style={{ width: `${pct}%` }} className={`h-full ${barColor}`} />
                      </div>
                      <p className="mt-2 truncate text-[11px] text-sage">
                        {dep.leaders.map((l) => l.leaderName.split(" ").pop()).join(", ")}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-stone-border bg-white p-5">
              <h2 className="font-mono text-sm font-bold uppercase text-forest-dark">
                Đối soát CTV: {data.user.fullName}
              </h2>
              <div className="mt-3 flex gap-4 border-b border-stone-border text-sm font-semibold">
                <button
                  onClick={() => setCtvSubTab("deposited")}
                  className={`pb-2 ${
                    ctvSubTab === "deposited"
                      ? "border-b-2 border-ember text-ember"
                      : "text-sage"
                  }`}
                >
                  Đã Cọc
                </button>
                <button
                  onClick={() => setCtvSubTab("completed")}
                  className={`pb-2 ${
                    ctvSubTab === "completed"
                      ? "border-b-2 border-ember text-ember"
                      : "text-sage"
                  }`}
                >
                  Hoàn Thành
                </button>
              </div>
              <div className="mt-3 rounded-xl bg-ember/10 p-3 text-xs text-forest-dark">
                Thù lao cố định: <strong>Khách mới 4%, khách cũ 1%</strong>. Lương tính theo số
                khách hoàn thành tour hàng tháng!
              </div>

              <div className="mt-4 space-y-2.5">
                {myCtvBookings.length === 0 ? (
                  <p className="py-8 text-center text-sm text-sage">
                    Chưa có đơn CTV nào trong tháng này.
                  </p>
                ) : (
                  myCtvBookings.map((bk) => {
                    const cus = customerMap.get(bk.customerId);
                    const rate = bk.isReturningCustomer ? 0.01 : 0.04;
                    const comm = Math.round((bk.unitPriceVnd - bk.discountVnd) * rate);
                    return (
                      <div
                        key={bk.id}
                        className="flex items-center justify-between rounded-2xl border border-stone-border p-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-forest-dark">{cus?.fullName}</p>
                          <p className="text-xs text-sage">
                            {bk.isReturningCustomer ? "Khách cũ (1%)" : "Khách mới (4%)"} ·{" "}
                            {bk.bookingCode}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold text-emerald-700">
                          +{formatVnd(comm)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==================== VIEW 5: LỊCH SỬ & LƯƠNG ====================
  const renderSalary = () => {
    const items = myDepartures
      .filter((d) => d.startDate.startsWith(monthKey))
      .map((d) => {
        const assignment =
          d.leaders.find((l) => l.leaderId === data.user.id) || d.leaders[0];
        const guests = data.bookings.filter((b) => b.departureId === d.id).length;
        return { dep: d, assignment, guests };
      });
    const totalSalary = items.reduce(
      (s, x) => s + (x.assignment?.baseSalaryVnd || 0) + (x.assignment?.bonusTipVnd || 0),
      0
    );

    return (
      <div className="pb-14">
        <div className="bg-forest-dark text-white">
          <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <button
              onClick={() => setView("home")}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              Tour phụ trách
            </button>
            <p className="mt-4 font-mono text-xs font-bold uppercase text-amber-300">
              Lịch sử dẫn đoàn
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold">Lịch sử & Lương</h1>
            <input
              type="month"
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className="mt-3 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="mx-auto -mt-7 max-w-5xl space-y-4 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-stone-border bg-white p-5 shadow-md">
            <p className="font-mono text-xs font-bold uppercase text-sage">
              Tổng lương tháng {monthKey.split("-").reverse().join("/")}
            </p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-ember">
              {formatVnd(totalSalary)}
            </p>
            <span className="mt-2 inline-block rounded-full bg-ember/10 px-3 py-1 text-xs font-bold text-ember">
              {items.length} chuyến đi
            </span>
          </div>

          {items.map(({ dep, assignment, guests }, i) => (
            <div
              key={dep.id}
              className="rounded-3xl border border-stone-border bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-serif text-lg font-bold text-forest-dark">
                    #{i + 1} · {dep.tourName}
                  </p>
                  <p className="mt-0.5 text-xs text-sage">
                    {dep.startDate.split("-").reverse().join("/")} · {guests} khách
                  </p>
                  <div className="mt-2 flex gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                      <Shield className="h-3 w-3" />
                      {assignment?.tripRole === "main" ? "Leader chính" : "Sup"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        assignment?.payrollStatus === "paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {assignment?.payrollStatus === "paid" ? "Đã chi trả" : "Chờ xử lý"}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-sage">THỰC NHẬN</p>
                  <p className="font-mono text-lg font-extrabold text-ember">
                    {formatVnd(
                      (assignment?.baseSalaryVnd || 0) + (assignment?.bonusTipVnd || 0)
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-stone-bg p-3 text-xs">
                <div>
                  <p className="text-sage">Cơ bản</p>
                  <p className="font-mono text-sm font-bold text-forest-dark">
                    {formatVnd(assignment?.baseSalaryVnd || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sage">Thưởng / Tip</p>
                  <p className="font-mono text-sm font-bold text-emerald-700">
                    +{formatVnd(assignment?.bonusTipVnd || 0)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-stone-bg">
      {/* Full Responsive Web Container (mobile 1-col -> desktop wide dashboard) */}
      <div className="min-h-screen w-full">
        {toast && (
          <div className="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-forest-dark px-4 py-2 text-xs font-semibold text-white shadow-xl">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        )}

        {view === "home" && renderHome()}
        {view === "checkin" && renderCheckin()}
        {view === "trip_detail" && renderTripDetail()}
        {view === "sales" && renderSales()}
        {view === "salary" && renderSalary()}
      </div>

      {/* Enlarged QR Modal */}
      {qrZoomUrl && (
        <div
          onClick={() => setQrZoomUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <p className="font-serif text-base font-bold text-forest-dark">
                Quét mã vào nhóm Zalo đoàn
              </p>
              <button onClick={() => setQrZoomUrl(null)}>
                <X className="h-5 w-5 text-sage" />
              </button>
            </div>
            <div className="my-5 flex justify-center rounded-2xl bg-stone-bg p-6">
              <QrCode className="h-40 w-40 text-forest-dark" />
            </div>
            <p className="break-all font-mono text-xs text-sage">{qrZoomUrl}</p>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {pwModal && (
        <div
          onClick={() => setPwModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleChangePassword}
            className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="font-serif text-lg font-bold text-forest-dark">Đổi mật khẩu</h3>
            <input
              type="password"
              required
              value={oldPw}
              onChange={(e) => setOldPw(e.target.value)}
              placeholder="Mật khẩu hiện tại"
              className="w-full rounded-xl border border-stone-border px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Mật khẩu mới (>= 6 ký tự)"
              className="w-full rounded-xl border border-stone-border px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPwModal(false)}
                className="rounded-full px-4 py-2 text-xs font-semibold text-sage"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white"
              >
                Lưu mật khẩu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
