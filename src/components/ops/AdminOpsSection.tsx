"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Filter,
  History,
  Inbox,
  LayoutDashboard,
  Lock,
  Plus,
  Receipt,
  Save,
  Search,
  Shield,
  Unlock,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type {
  AuditLog,
  CrmCustomer,
  Departure,
  DepartureRuntimePhase,
  DepartureStatus,
  ExpenseCategory,
  LeaderLevel,
  OpsBooking,
  OpsLead,
  PaymentTransaction,
  PublicStaffUser,
  StaffRole,
} from "@/types/ops";
import { formatVnd } from "@/lib/utils";

export type AdminOpsMode =
  | "overview"
  | "departures"
  | "customers_leads"
  | "teams"
  | "finance"
  | "accounts";

interface OpsWorkspace {
  user: PublicStaffUser;
  creatableRoles: StaffRole[];
  users: PublicStaffUser[];
  customers: CrmCustomer[];
  departures: Departure[];
  bookings: OpsBooking[];
  leads: OpsLead[];
  payments: PaymentTransaction[];
  auditLogs: AuditLog[];
  tours: { slug: string; name: string; shortName?: string; priceVnd: number; maxGuests: number }[];
}

function roleLabel(role: StaffRole): string {
  if (role === "super_admin") return "Admin Chính";
  if (role === "admin") return "Điều hành";
  if (role === "accountant") return "Kế toán";
  if (role === "sale") return "Sale / CSKH";
  return "Leader";
}

function phaseBadge(phase: DepartureRuntimePhase) {
  if (phase === "in_progress")
    return { label: "Đang đi trên núi", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" };
  if (phase === "upcoming")
    return { label: "Sắp khởi hành", cls: "bg-amber-100 text-amber-800 border-amber-200" };
  if (phase === "completed")
    return { label: "Đã hoàn thành", cls: "bg-slate-100 text-slate-700 border-slate-200" };
  return { label: "Đã hủy", cls: "bg-red-100 text-red-700 border-red-200" };
}

function tierBadge(tier: CrmCustomer["tier"]) {
  if (tier === "legend") return { label: "Legend (10+)", cls: "bg-purple-100 text-purple-800" };
  if (tier === "summit") return { label: "Summit (5+)", cls: "bg-amber-100 text-amber-800" };
  if (tier === "explorer") return { label: "Explorer (2+)", cls: "bg-emerald-100 text-emerald-800" };
  return { label: "Khách mới", cls: "bg-slate-100 text-slate-700" };
}

function isBirthdayNear(dob: string, tripDate: string): boolean {
  if (!dob || !tripDate || dob.length < 10 || tripDate.length < 10) return false;
  const [, bm, bd] = dob.split("-").map(Number);
  const [ty, tm, td] = tripDate.split("-").map(Number);
  if (!bm || !bd || !ty || !tm || !td) return false;
  const bDate = new Date(ty, bm - 1, bd);
  const tDate = new Date(ty, tm - 1, td);
  const diff = Math.abs((bDate.getTime() - tDate.getTime()) / (1000 * 3600 * 24));
  return diff <= 7 || Math.abs(diff - 365) <= 7;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminOpsSection({
  mode,
  onToast,
  onNavigateMode,
}: {
  mode: AdminOpsMode;
  onToast: (msg: string) => void;
  onNavigateMode?: (target: AdminOpsMode) => void;
}) {
  const [ops, setOps] = useState<OpsWorkspace | null>(null);
  const [loading, setLoading] = useState(true);

  // Departures state
  const [depPhaseTab, setDepPhaseTab] = useState<DepartureRuntimePhase | "all">("all");
  const [depTourFilter, setDepTourFilter] = useState("all");
  const [depLeaderFilter, setDepLeaderFilter] = useState("all");
  const [showCreateDep, setShowCreateDep] = useState(false);
  const [selectedDepId, setSelectedDepId] = useState<string | null>(null);
  const [depModalTab, setDepModalTab] = useState<"guests" | "logistics" | "pnl">("guests");
  const [depGuestFilter, setDepGuestFilter] = useState<"all" | "debt" | "no_waiver" | "special">("all");

  // Create departure form
  const [depTourSlug, setDepTourSlug] = useState("ky-quan-san");
  const [depStartDate, setDepStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [depEndDate, setDepEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 16);
    return d.toISOString().slice(0, 10);
  });
  const [depMinGuests, setDepMinGuests] = useState(6);
  const [depMaxGuests, setDepMaxGuests] = useState(14);
  const [depVehicle, setDepVehicle] = useState("Limousine 16 chỗ");
  const [depDriverName, setDepDriverName] = useState("");
  const [depDriverPhone, setDepDriverPhone] = useState("");
  const [depPorterName, setDepPorterName] = useState("");
  const [depPorterPhone, setDepPorterPhone] = useState("");
  const [depPorterCount, setDepPorterCount] = useState(4);
  const [depMainLeader, setDepMainLeader] = useState("");
  const [depSupLeader, setDepSupLeader] = useState("");
  const [depZaloUrl, setDepZaloUrl] = useState("https://zalo.me/g/verung-doan");

  // Edit departure logistics form (synced when opening a departure)
  const [editDepForm, setEditDepForm] = useState<{
    vehicleInfo: string;
    driverName: string;
    driverPhone: string;
    porterLeaderName: string;
    porterLeaderPhone: string;
    porterCount: number;
    campInfo: string;
    zaloGroupUrl: string;
    minGuests: number;
    maxGuests: number;
    status: DepartureStatus;
  } | null>(null);

  // Add expense inside departure modal
  const [expCat, setExpCat] = useState<ExpenseCategory>("vehicle");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState(0);

  // Customers & Leads sub-tab
  const [crmSubTab, setCrmSubTab] = useState<"customers" | "leads">("customers");
  const [crmQuery, setCrmQuery] = useState("");
  const [crmTourFilter, setCrmTourFilter] = useState("all");
  const [crmMonthFilter, setCrmMonthFilter] = useState("");
  const [crmSaleFilter, setCrmSaleFilter] = useState("all");
  const [crmTierFilter, setCrmTierFilter] = useState("all");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Teams (Sale & Leader) sub-tab + edit staff modal
  const [teamSubTab, setTeamSubTab] = useState<"sales" | "leaders">("sales");
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [editStaffForm, setEditStaffForm] = useState<{
    fullName: string;
    phone: string;
    email: string;
    idCardNumber: string;
    address: string;
    leaderLevel: LeaderLevel;
    specialtyTours: string;
    monthlyKpiVnd: number;
    commissionRate: number;
    bankInfo: string;
    notes: string;
    password: string;
  } | null>(null);

  // Finance sub-tab
  const [finSubTab, setFinSubTab] = useState<"approvals" | "pnl" | "payroll">("approvals");

  // Accounts & Audit sub-tab
  const [accSubTab, setAccSubTab] = useState<"users" | "audit">("users");
  const [auditSearch, setAuditSearch] = useState("");

  // Create account form
  const [newUsername, setNewUsername] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("123456");
  const [newBirthday, setNewBirthday] = useState("1998-01-01");
  const [newGender, setNewGender] = useState<"male" | "female">("male");
  const [newRole, setNewRole] = useState<StaffRole>("sale");
  const [newLeaderLevel, setNewLeaderLevel] = useState<LeaderLevel>("sup");
  const [newMonthlyKpi, setNewMonthlyKpi] = useState(100000000);
  const [newBankInfo, setNewBankInfo] = useState("");

  const loadOps = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ops/workspace");
      if (!res.ok) return;
      const json: OpsWorkspace = await res.json();
      setOps(json);
      if (json.creatableRoles.length && !json.creatableRoles.includes(newRole)) {
        setNewRole(json.creatableRoles[0]);
      }
      const leaders = json.users.filter((u) => u.role === "leader" && u.isActive);
      if (leaders.length && !depMainLeader) setDepMainLeader(leaders[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const customerMap = useMemo(() => {
    const m = new Map<string, CrmCustomer>();
    ops?.customers.forEach((c) => m.set(c.id, c));
    return m;
  }, [ops]);

  const departureMap = useMemo(() => {
    const m = new Map<string, Departure>();
    ops?.departures.forEach((d) => m.set(d.id, d));
    return m;
  }, [ops]);

  const openDepartureModal = (dep: Departure, initialTab: "guests" | "logistics" | "pnl" = "guests") => {
    setSelectedDepId(dep.id);
    setDepModalTab(initialTab);
    setDepGuestFilter("all");
    setEditDepForm({
      vehicleInfo: dep.vehicleInfo,
      driverName: dep.driverName,
      driverPhone: dep.driverPhone,
      porterLeaderName: dep.porterLeaderName,
      porterLeaderPhone: dep.porterLeaderPhone,
      porterCount: dep.porterCount,
      campInfo: dep.campInfo,
      zaloGroupUrl: dep.zaloGroupUrl,
      minGuests: dep.minGuests,
      maxGuests: dep.maxGuests,
      status: dep.status,
    });
  };

  const openStaffModal = (u: PublicStaffUser) => {
    setSelectedStaffId(u.id);
    setEditStaffForm({
      fullName: u.fullName,
      phone: u.phone,
      email: u.email || "",
      idCardNumber: u.idCardNumber || "",
      address: u.address || "",
      leaderLevel: (u.leaderLevel as LeaderLevel) || "sup",
      specialtyTours: u.specialtyTours || "",
      monthlyKpiVnd: u.monthlyKpiVnd || 0,
      commissionRate: u.commissionRate || 0.04,
      bankInfo: u.bankInfo || "",
      notes: u.notes || "",
      password: "",
    });
  };

  if (loading && !ops) {
    return (
      <div className="rounded-3xl border border-stone-border bg-white p-10 text-center text-sm text-sage">
        Đang tải dữ liệu vận hành SQLite...
      </div>
    );
  }

  if (!ops) {
    return (
      <div className="rounded-3xl border border-stone-border bg-white p-8 text-center text-sm text-sage">
        Vui lòng đăng nhập qua <strong>/login</strong> bằng tài khoản Admin Chính (
        <code>admin / verung2026</code>) hoặc Kế toán (<code>ketoan1 / 123456</code>).
      </div>
    );
  }

  const salesUsers = ops.users.filter((u) => u.role === "sale");
  const leaderUsers = ops.users.filter((u) => u.role === "leader");
  const activeBookings = ops.bookings.filter(
    (b) => b.status !== "cancelled" && b.status !== "rescheduled"
  );

  const calcDepartureStats = (dep: Departure) => {
    const bks = ops.bookings.filter(
      (b) => b.departureId === dep.id && b.status !== "cancelled" && b.status !== "rescheduled"
    );
    const revenue = bks.reduce((s, b) => s + b.totalPayableVnd, 0);
    const collected = bks.reduce((s, b) => s + b.paidVnd, 0);
    const remaining = bks.reduce((s, b) => s + b.remainingVnd, 0);
    const leaderSalary = dep.leaders.reduce(
      (s, l) => s + l.baseSalaryVnd + l.allowanceVnd + l.bonusTipVnd,
      0
    );
    const approvedExpenses = dep.expenses
      .filter((e) => e.status !== "rejected")
      .reduce((s, e) => s + e.amountVnd, 0);
    const saleCommission = Math.round(revenue * 0.04);
    const totalCost = leaderSalary + approvedExpenses + saleCommission;
    const grossProfit = revenue - totalCost;
    const boarded = bks.filter((b) => b.checkinStatus === "boarded").length;
    const maleCount = bks.filter((b) => customerMap.get(b.customerId)?.gender === "male").length;
    const femaleCount = bks.length - maleCount;
    const missingWaiver = bks.filter((b) => !b.waiverSignedAt).length;
    return {
      bks,
      revenue,
      collected,
      remaining,
      leaderSalary,
      approvedExpenses,
      saleCommission,
      totalCost,
      grossProfit,
      boarded,
      maleCount,
      femaleCount,
      missingWaiver,
    };
  };

  // Actions
  const handleCreateDeparture = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ops/departures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tourSlug: depTourSlug,
        startDate: depStartDate,
        endDate: depEndDate,
        minGuests: depMinGuests,
        maxGuests: depMaxGuests,
        vehicleInfo: depVehicle,
        driverName: depDriverName,
        driverPhone: depDriverPhone,
        porterLeaderName: depPorterName,
        porterLeaderPhone: depPorterPhone,
        porterCount: depPorterCount,
        zaloGroupUrl: depZaloUrl,
        mainLeaderId: depMainLeader,
        supLeaderId: depSupLeader,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || "Không tạo được chuyến đi");
      return;
    }
    setShowCreateDep(false);
    onToast("Đã mở lịch khởi hành mới!");
    await loadOps();
  };

  const handleUpdateDep = async (departureId: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/ops/departures", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ departureId, ...patch }),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || "Lỗi cập nhật chuyến đi");
      return;
    }
    onToast("Đã lưu thay đổi chuyến đi!");
    await loadOps();
  };

  const handleAddCompanyExpense = async (departureId: string) => {
    if (!expDesc.trim() || expAmount <= 0) {
      onToast("Nhập mô tả và số tiền > 0");
      return;
    }
    const res = await fetch("/api/ops/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        departureId,
        category: expCat,
        description: expDesc,
        amountVnd: expAmount,
        paidBy: "company",
      }),
    });
    if (!res.ok) {
      const d = await res.json();
      onToast(d.error || "Lỗi thêm chi phí");
      return;
    }
    setExpDesc("");
    setExpAmount(0);
    onToast("Đã thêm khoản chi vào P&L chuyến!");
    await loadOps();
  };

  const handleVerifyPayment = async (txId: string, decision: "verified" | "rejected") => {
    const res = await fetch("/api/ops/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactionId: txId, decision }),
    });
    if (res.ok) {
      onToast(decision === "verified" ? "Đã duyệt giao dịch!" : "Đã từ chối giao dịch.");
      await loadOps();
    }
  };

  const handleVerifyExpense = async (expenseId: string, decision: "approved" | "rejected") => {
    const res = await fetch("/api/ops/expenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expenseId, decision }),
    });
    if (res.ok) {
      onToast(decision === "approved" ? "Đã duyệt khoản chi!" : "Đã từ chối khoản chi.");
      await loadOps();
    }
  };

  const handleReassignLead = async (leadId: string, assignedSaleId: string) => {
    const res = await fetch("/api/ops/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, assignedSaleId }),
    });
    if (res.ok) {
      onToast("Đã phân công lại Sale phụ trách Lead!");
      await loadOps();
    }
  };

  const handleSaveStaffProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId || !editStaffForm) return;
    const payload: Record<string, unknown> = {
      userId: selectedStaffId,
      fullName: editStaffForm.fullName,
      phone: editStaffForm.phone,
      email: editStaffForm.email,
      idCardNumber: editStaffForm.idCardNumber,
      address: editStaffForm.address,
      leaderLevel: editStaffForm.leaderLevel,
      specialtyTours: editStaffForm.specialtyTours,
      monthlyKpiVnd: editStaffForm.monthlyKpiVnd,
      commissionRate: editStaffForm.commissionRate,
      bankInfo: editStaffForm.bankInfo,
      notes: editStaffForm.notes,
    };
    if (editStaffForm.password.trim().length >= 6) {
      payload.password = editStaffForm.password.trim();
    }
    const res = await fetch("/api/ops/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || "Không cập nhật được nhân sự");
      return;
    }
    onToast("Đã cập nhật hồ sơ nhân sự!");
    setEditStaffForm((f) => (f ? { ...f, password: "" } : null));
    await loadOps();
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ops/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: newUsername,
        password: newPassword,
        fullName: newFullName,
        phone: newPhone,
        email: newEmail,
        gender: newGender,
        birthday: newBirthday,
        role: newRole,
        leaderLevel: newRole === "leader" ? newLeaderLevel : null,
        monthlyKpiVnd: newRole === "sale" ? newMonthlyKpi : 0,
        bankInfo: newBankInfo,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      onToast(d.error || "Không tạo được tài khoản");
      return;
    }
    setNewUsername("");
    setNewFullName("");
    setNewPhone("");
    setNewEmail("");
    setNewBankInfo("");
    onToast(`Đã tạo tài khoản ${d.user.username} (${roleLabel(d.user.role)})`);
    await loadOps();
  };

  const handleToggleUser = async (u: PublicStaffUser) => {
    const res = await fetch("/api/ops/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u.id, isActive: !u.isActive }),
    });
    if (res.ok) {
      onToast(u.isActive ? `Đã khóa ${u.username}` : `Đã mở khóa ${u.username}`);
      await loadOps();
    }
  };

  // Exports
  const exportInsurance = (dep: Departure) => {
    const { bks } = calcDepartureStats(dep);
    downloadCsv(
      `bao-hiem-${dep.tourSlug}-${dep.startDate}.csv`,
      ["STT", "Họ và tên", "Giới tính", "Ngày sinh", "Số CCCD", "SĐT", "Cung đường", "Ngày đi", "Ngày về"],
      bks.map((b, i) => {
        const c = customerMap.get(b.customerId);
        return [
          i + 1,
          c?.fullName || "",
          c?.gender === "male" ? "Nam" : "Nữ",
          c?.dob || "",
          c?.idCardNumber || "",
          c?.phone || "",
          dep.tourName,
          dep.startDate,
          dep.endDate,
        ];
      })
    );
    onToast("Đã xuất file Excel Mua Bảo Hiểm!");
  };

  const exportBorderPermit = (dep: Departure) => {
    const { bks } = calcDepartureStats(dep);
    downloadCsv(
      `bien-phong-${dep.tourSlug}-${dep.startDate}.csv`,
      ["STT", "Họ và tên", "Giới tính", "Ngày sinh", "Số CCCD", "Địa chỉ thường trú", "SĐT", "Liên hệ khẩn cấp"],
      bks.map((b, i) => {
        const c = customerMap.get(b.customerId);
        return [
          i + 1,
          c?.fullName || "",
          c?.gender === "male" ? "Nam" : "Nữ",
          c?.dob || "",
          c?.idCardNumber || "",
          c?.address || "",
          c?.phone || "",
          `${c?.emergencyContactName || ""} ${c?.emergencyContactPhone || ""}`.trim(),
        ];
      })
    );
    onToast("Đã xuất danh sách Biên phòng / Kiểm lâm!");
  };

  const exportMedals = (dep: Departure) => {
    const { bks } = calcDepartureStats(dep);
    downloadCsv(
      `huy-chuong-${dep.tourSlug}-${dep.startDate}.csv`,
      ["STT", "Họ tên khách", "Tên khắc Huy chương", "Ngày sinh", "Sinh nhật gần chuyến", "Ăn chay / Dị ứng"],
      bks.map((b, i) => {
        const c = customerMap.get(b.customerId);
        return [
          i + 1,
          c?.fullName || "",
          b.medalName || c?.defaultMedalName || "",
          c?.dob || "",
          isBirthdayNear(c?.dob || "", dep.startDate) ? "CÓ — CHUẨN BỊ QUÀ" : "",
          b.dietaryNote || c?.dietaryNote || "",
        ];
      })
    );
    onToast("Đã xuất danh sách Khắc Huy chương & Sinh nhật!");
  };

  const exportPickupList = (dep: Departure) => {
    const { bks } = calcDepartureStats(dep);
    downloadCsv(
      `diem-don-${dep.tourSlug}-${dep.startDate}.csv`,
      ["Điểm đón", "Họ và tên", "SĐT", "Hình thức", "Còn thiếu (VNĐ)", "Điểm danh"],
      bks.map((b) => {
        const c = customerMap.get(b.customerId);
        return [
          b.pickupPointName,
          c?.fullName || "",
          c?.phone || "",
          b.transportMode === "self_travel" ? "Tự túc" : "Đi cùng xe",
          b.remainingVnd,
          b.checkinStatus,
        ];
      })
    );
    onToast("Đã xuất danh sách Điểm đón cho Nhà xe!");
  };

  // =========================================================================
  // 1. OVERVIEW (TỔNG QUAN ĐIỀU HÀNH)
  // =========================================================================
  if (mode === "overview") {
    const inProgressDeps = ops.departures.filter((d) => d.runtimePhase === "in_progress");
    const upcomingDeps = ops.departures.filter((d) => d.runtimePhase === "upcoming");
    const completedDeps = ops.departures.filter((d) => d.runtimePhase === "completed");
    const totalRevenue = activeBookings.reduce((s, b) => s + b.totalPayableVnd, 0);
    const totalRemaining = activeBookings.reduce((s, b) => s + b.remainingVnd, 0);
    const pendingPayments = ops.payments.filter((p) => p.status === "pending");
    const pendingExpenses = ops.departures.flatMap((d) =>
      d.expenses.filter((e) => e.status === "pending")
    );
    const underMinDeps = upcomingDeps.filter(
      (d) => calcDepartureStats(d).bks.length < d.minGuests
    );
    const missingWaiverBookings = activeBookings.filter((b) => {
      const dep = departureMap.get(b.departureId);
      return dep && dep.runtimePhase === "upcoming" && !b.waiverSignedAt;
    });
    const holdingBookings = activeBookings.filter((b) => b.status === "hold");

    return (
      <div className="space-y-6">
        {/* 4 KPI cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <button
            onClick={() => onNavigateMode?.("departures")}
            className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 text-left transition hover:shadow-md"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-700">
              <span>Tour đang đi hôm nay</span>
              <Compass className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-emerald-950">{inProgressDeps.length}</p>
            <p className="mt-1 text-sm text-emerald-800">
              {inProgressDeps.reduce((s, d) => s + calcDepartureStats(d).bks.length, 0)} khách đang trên núi
            </p>
          </button>

          <button
            onClick={() => onNavigateMode?.("departures")}
            className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 text-left transition hover:shadow-md"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-800">
              <span>Tour sắp khởi hành</span>
              <Calendar className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-amber-950">{upcomingDeps.length}</p>
            <p className="mt-1 text-sm text-amber-900">
              {upcomingDeps.reduce((s, d) => s + calcDepartureStats(d).bks.length, 0)} khách · {completedDeps.length} đoàn đã xong
            </p>
          </button>

          <button
            onClick={() => onNavigateMode?.("finance")}
            className="rounded-3xl border border-stone-border bg-white p-5 text-left transition hover:border-moss hover:shadow-md"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sage">
              <span>Tổng doanh thu đơn</span>
              <Wallet className="h-4 w-4 text-ember" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-forest-dark">{formatVnd(totalRevenue)}</p>
            <p className="mt-1 text-sm font-medium text-ember">
              Còn phải thu: {formatVnd(totalRemaining)}
            </p>
          </button>

          <button
            onClick={() => onNavigateMode?.("finance")}
            className="rounded-3xl border border-stone-border bg-white p-5 text-left transition hover:border-moss hover:shadow-md"
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sage">
              <span>Chờ kế toán duyệt</span>
              <Receipt className="h-4 w-4 text-ember" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-bark">
              {pendingPayments.length + pendingExpenses.length}
            </p>
            <p className="mt-1 text-sm text-sage">
              {pendingPayments.length} bill thanh toán · {pendingExpenses.length} chi hộ
            </p>
          </button>
        </div>

        {/* Actionable Alerts + Live Snapshot */}
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-3xl border border-stone-border bg-white p-6">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-bark">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Cảnh báo vận hành cần xử lý
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              {underMinDeps.map((d) => {
                const st = calcDepartureStats(d);
                return (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3"
                  >
                    <div>
                      <p className="font-bold text-amber-950">
                        Đoàn thiếu khách: {d.tourShortName} ({d.startDate})
                      </p>
                      <p className="text-xs text-amber-800">
                        Hiện có {st.bks.length}/{d.minGuests} khách tối thiểu (Max {d.maxGuests})
                      </p>
                    </div>
                    <button
                      onClick={() => onNavigateMode?.("departures")}
                      className="rounded-full bg-amber-200 px-3 py-1 text-xs font-bold text-amber-950 hover:bg-amber-300"
                    >
                      Xem đoàn →
                    </button>
                  </div>
                );
              })}

              {holdingBookings.map((b) => {
                const c = customerMap.get(b.customerId);
                const d = departureMap.get(b.departureId);
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3"
                  >
                    <div>
                      <p className="font-bold text-blue-950">
                        Giữ chỗ 24h chưa cọc: {c?.fullName} ({b.bookingCode})
                      </p>
                      <p className="text-xs text-blue-800">
                        {d?.tourShortName} ({d?.startDate}) · Sale: {b.saleName}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-200 px-3 py-1 text-xs font-bold text-blue-950">
                      Chờ cọc
                    </span>
                  </div>
                );
              })}

              {missingWaiverBookings.length > 0 && (
                <div className="rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3">
                  <p className="font-bold text-red-900">
                    {missingWaiverBookings.length} khách sắp khởi hành chưa ký E-Waiver
                  </p>
                  <p className="mt-1 text-xs text-red-700">
                    {missingWaiverBookings
                      .map((b) => `${customerMap.get(b.customerId)?.fullName} (${b.bookingCode})`)
                      .join(", ")}
                  </p>
                </div>
              )}

              {underMinDeps.length === 0 &&
                holdingBookings.length === 0 &&
                missingWaiverBookings.length === 0 && (
                  <p className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
                    Mọi đoàn sắp khởi hành đều đang ổn định!
                  </p>
                )}
            </div>
          </div>

          <div className="rounded-3xl border border-stone-border bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-bark">
                <LayoutDashboard className="h-5 w-5 text-ember" />
                Đoàn Đang đi & Sắp khởi hành
              </h3>
              <button
                onClick={() => onNavigateMode?.("departures")}
                className="text-xs font-bold text-ember hover:underline"
              >
                Quản lý tất cả →
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {[...inProgressDeps, ...upcomingDeps].map((d) => {
                const st = calcDepartureStats(d);
                const badge = phaseBadge(d.runtimePhase);
                return (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-border bg-stone-bg/40 px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="font-bold text-bark">{d.tourShortName}</span>
                      </div>
                      <p className="mt-1 text-xs text-sage">
                        {d.startDate} → {d.endDate} · Leader:{" "}
                        {d.leaders.map((l) => l.leaderName).join(", ") || "Chưa gán"}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-bold text-forest-dark">
                        {st.bks.length}/{d.maxGuests} khách ({st.boarded} đã lên xe)
                      </p>
                      <p className="font-medium text-ember">Còn thu: {formatVnd(st.remaining)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. DEPARTURES (CHUYẾN ĐI — CÓ 3 TAB TRONG MODAL + SỬA HẬU CẦN)
  // =========================================================================
  if (mode === "departures") {
    const counts = {
      all: ops.departures.length,
      in_progress: ops.departures.filter((d) => d.runtimePhase === "in_progress").length,
      upcoming: ops.departures.filter((d) => d.runtimePhase === "upcoming").length,
      completed: ops.departures.filter((d) => d.runtimePhase === "completed").length,
      cancelled: ops.departures.filter((d) => d.runtimePhase === "cancelled").length,
    };

    const filteredDeps = ops.departures.filter((d) => {
      if (depPhaseTab !== "all" && d.runtimePhase !== depPhaseTab) return false;
      if (depTourFilter !== "all" && d.tourSlug !== depTourFilter) return false;
      if (depLeaderFilter !== "all" && !d.leaders.some((l) => l.leaderId === depLeaderFilter)) {
        return false;
      }
      return true;
    });

    const selectedDep = selectedDepId ? departureMap.get(selectedDepId) || null : null;
    const selectedStats = selectedDep ? calcDepartureStats(selectedDep) : null;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: "all", label: `Tất cả (${counts.all})` },
                { id: "in_progress", label: `Đang đi (${counts.in_progress})` },
                { id: "upcoming", label: `Sắp tới (${counts.upcoming})` },
                { id: "completed", label: `Đã hoàn thành (${counts.completed})` },
                { id: "cancelled", label: `Đã hủy (${counts.cancelled})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setDepPhaseTab(t.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
                  depPhaseTab === t.id
                    ? "bg-forest-dark text-white"
                    : "border border-stone-border bg-white text-bark hover:border-moss"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {ops.user.role !== "accountant" && (
            <button
              onClick={() => setShowCreateDep((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-ember px-4 py-2.5 text-sm font-bold text-white hover:bg-ember-dark"
            >
              <Plus className="h-4 w-4" />
              Mở chuyến khởi hành mới
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-border bg-white p-3.5 text-sm">
          <span className="inline-flex items-center gap-1 font-semibold text-sage">
            <Filter className="h-4 w-4" /> Lọc:
          </span>
          <select
            value={depTourFilter}
            onChange={(e) => setDepTourFilter(e.target.value)}
            className="rounded-xl border border-stone-border bg-stone-bg/50 px-3 py-2 text-sm font-medium"
          >
            <option value="all">Tất cả cung đường</option>
            {ops.tours.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={depLeaderFilter}
            onChange={(e) => setDepLeaderFilter(e.target.value)}
            className="rounded-xl border border-stone-border bg-stone-bg/50 px-3 py-2 text-sm font-medium"
          >
            <option value="all">Tất cả Leader</option>
            {leaderUsers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.fullName}
              </option>
            ))}
          </select>
        </div>

        {/* Create Departure Form */}
        {showCreateDep && (
          <form
            onSubmit={handleCreateDeparture}
            className="rounded-3xl border border-ember/30 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-bark">Mở lịch khởi hành mới</h3>
              <button
                type="button"
                onClick={() => setShowCreateDep(false)}
                className="rounded-full p-1 text-sage hover:bg-stone-bg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-xs font-semibold text-sage">Cung đường</label>
                <select
                  value={depTourSlug}
                  onChange={(e) => setDepTourSlug(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                >
                  {ops.tours.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name} ({formatVnd(t.priceVnd)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Ngày đi</label>
                <input
                  type="date"
                  value={depStartDate}
                  onChange={(e) => setDepStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Ngày về</label>
                <input
                  type="date"
                  value={depEndDate}
                  onChange={(e) => setDepEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-sage">Min khách</label>
                  <input
                    type="number"
                    value={depMinGuests}
                    onChange={(e) => setDepMinGuests(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-sage">Max khách</label>
                  <input
                    type="number"
                    value={depMaxGuests}
                    onChange={(e) => setDepMaxGuests(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Leader Chính (Main)</label>
                <select
                  value={depMainLeader}
                  onChange={(e) => setDepMainLeader(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                >
                  <option value="">-- Chưa phân công --</option>
                  {leaderUsers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.fullName} ({l.leaderLevel || "sup"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Leader Phụ (Sup)</label>
                <select
                  value={depSupLeader}
                  onChange={(e) => setDepSupLeader(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                >
                  <option value="">-- Không có --</option>
                  {leaderUsers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Nhà xe / Biển số</label>
                <input
                  value={depVehicle}
                  onChange={(e) => setDepVehicle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Tài xế & SĐT</label>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <input
                    placeholder="Tên tài xế"
                    value={depDriverName}
                    onChange={(e) => setDepDriverName(e.target.value)}
                    className="rounded-xl border border-stone-border px-2.5 py-2 text-xs"
                  />
                  <input
                    placeholder="SĐT"
                    value={depDriverPhone}
                    onChange={(e) => setDepDriverPhone(e.target.value)}
                    className="rounded-xl border border-stone-border px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-sage">Trưởng Porter & Số lượng</label>
                <div className="mt-1 grid grid-cols-3 gap-1.5">
                  <input
                    placeholder="Tên"
                    value={depPorterName}
                    onChange={(e) => setDepPorterName(e.target.value)}
                    className="rounded-xl border border-stone-border px-2.5 py-2 text-xs"
                  />
                  <input
                    placeholder="SĐT"
                    value={depPorterPhone}
                    onChange={(e) => setDepPorterPhone(e.target.value)}
                    className="rounded-xl border border-stone-border px-2.5 py-2 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="SL"
                    value={depPorterCount}
                    onChange={(e) => setDepPorterCount(Number(e.target.value))}
                    className="rounded-xl border border-stone-border px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="text-xs font-semibold text-sage">Link nhóm Zalo đoàn</label>
                <input
                  value={depZaloUrl}
                  onChange={(e) => setDepZaloUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateDep(false)}
                className="rounded-xl border border-stone-border px-4 py-2 text-sm font-semibold text-bark"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-forest-dark px-5 py-2 text-sm font-bold text-white hover:bg-moss"
              >
                Tạo chuyến đi (kiểm tra trùng lịch Leader)
              </button>
            </div>
          </form>
        )}

        {/* Departure Cards Grid */}
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredDeps.map((dep) => {
            const st = calcDepartureStats(dep);
            const badge = phaseBadge(dep.runtimePhase);
            const fillPct = Math.min(100, Math.round((st.bks.length / Math.max(1, dep.maxGuests)) * 100));
            return (
              <div
                key={dep.id}
                className="rounded-3xl border border-stone-border bg-white p-5 shadow-xs transition hover:border-moss"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="rounded-full bg-stone-bg px-2.5 py-0.5 text-xs font-semibold text-sage">
                        {dep.startDate} → {dep.endDate}
                      </span>
                      {dep.runtimePhase === "upcoming" && st.bks.length < dep.minGuests && (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                          Thiếu khách (&lt;{dep.minGuests})
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 font-serif text-xl font-bold text-bark">{dep.tourName}</h4>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openDepartureModal(dep, "guests")}
                      className="inline-flex items-center gap-1 rounded-full bg-forest-dark px-3.5 py-2 text-xs font-bold text-white hover:bg-moss"
                    >
                      <Eye className="h-3.5 w-3.5" /> Chi tiết
                    </button>
                    <button
                      onClick={() => openDepartureModal(dep, "logistics")}
                      className="inline-flex items-center gap-1 rounded-full border border-stone-border bg-white px-3 py-2 text-xs font-bold text-bark hover:border-ember"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Sửa
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-bark">
                      Sĩ số: {st.bks.length}/{dep.maxGuests} ({st.maleCount} Nam · {st.femaleCount} Nữ)
                    </span>
                    <span className="text-sage">Điểm danh: {st.boarded}/{st.bks.length}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stone-bg">
                    <div
                      className={`h-full rounded-full ${fillPct >= 80 ? "bg-emerald-600" : "bg-ember"}`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl bg-stone-bg/50 p-3.5 text-sm">
                  <div>
                    <span className="text-xs text-sage">Leader:</span>
                    <p className="font-bold text-bark">
                      {dep.leaders.map((l) => `${l.leaderName} (${l.tripRole})`).join(", ") || "Chưa gán"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-sage">Xe & Porter:</span>
                    <p className="font-bold text-bark">
                      {dep.vehicleInfo || "Chưa xếp"} · {dep.porterCount} porter
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-sage">Doanh thu:</span>
                    <p className="font-bold text-forest-dark">{formatVnd(st.revenue)}</p>
                  </div>
                  <div>
                    <span className="text-xs text-sage">Lãi gộp (P&L):</span>
                    <p className={`font-bold ${st.grossProfit >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                      {formatVnd(st.grossProfit)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* DEPARTURE DETAIL MODAL WITH 3 CLEAN TABS */}
        {selectedDep && selectedStats && editDepForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
            <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-border pb-4">
                <div>
                  <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${phaseBadge(selectedDep.runtimePhase).cls}`}>
                    {phaseBadge(selectedDep.runtimePhase).label}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-bold text-bark">
                    {selectedDep.tourName}
                  </h3>
                  <p className="text-sm text-sage">
                    {selectedDep.startDate} → {selectedDep.endDate} · {selectedStats.bks.length}/{selectedDep.maxGuests} khách ({selectedStats.maleCount} Nam / {selectedStats.femaleCount} Nữ)
                  </p>
                </div>
                <button
                  onClick={() => setSelectedDepId(null)}
                  className="rounded-full bg-stone-bg p-2 text-bark hover:bg-stone-border"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Inner Modal Tabs */}
              <div className="mt-4 flex gap-2 border-b border-stone-border pb-3">
                {[
                  { id: "guests", label: `Danh sách khách (${selectedStats.bks.length}) & Xuất file` },
                  { id: "logistics", label: "Hậu cần (Xe / Porter / Chỉnh sửa)" },
                  { id: "pnl", label: `Tài chính & P&L (${formatVnd(selectedStats.grossProfit)})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setDepModalTab(t.id as typeof depModalTab)}
                    className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                      depModalTab === t.id
                        ? "bg-forest-dark text-white"
                        : "bg-stone-bg text-bark hover:bg-stone-border/60"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* INNER TAB 1: GUESTS & EXPORTS */}
              {depModalTab === "guests" && (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "all", label: "Tất cả" },
                        { id: "debt", label: "Còn thiếu tiền" },
                        { id: "no_waiver", label: "Chưa ký E-Waiver" },
                        { id: "special", label: "Ăn chay / Y tế / SN" },
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setDepGuestFilter(f.id as typeof depGuestFilter)}
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            depGuestFilter === f.id
                              ? "bg-ember text-white"
                              : "border border-stone-border bg-white text-bark"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => exportInsurance(selectedDep)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Bảo Hiểm
                      </button>
                      <button
                        onClick={() => exportBorderPermit(selectedDep)}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-dark px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Biên Phòng
                      </button>
                      <button
                        onClick={() => exportMedals(selectedDep)}
                        className="inline-flex items-center gap-1 rounded-xl bg-ember px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Award className="h-3.5 w-3.5" /> Huy Chương
                      </button>
                      <button
                        onClick={() => exportPickupList(selectedDep)}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-border bg-stone-bg px-3 py-1.5 text-xs font-bold text-bark"
                      >
                        <Download className="h-3.5 w-3.5" /> Điểm Đón
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-stone-border">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-stone-bg text-xs uppercase text-sage">
                        <tr>
                          <th className="px-3 py-2.5">Mã đơn / Khách</th>
                          <th className="px-3 py-2.5">CCCD / Năm sinh</th>
                          <th className="px-3 py-2.5">Điểm đón</th>
                          <th className="px-3 py-2.5">Ăn chay / Y tế / SN</th>
                          <th className="px-3 py-2.5">Thanh toán</th>
                          <th className="px-3 py-2.5">E-Waiver & Điểm danh</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-border">
                        {selectedStats.bks
                          .filter((b) => {
                            const c = customerMap.get(b.customerId);
                            if (depGuestFilter === "debt") return b.remainingVnd > 0;
                            if (depGuestFilter === "no_waiver") return !b.waiverSignedAt;
                            if (depGuestFilter === "special") {
                              return Boolean(
                                b.dietaryNote ||
                                  c?.dietaryNote ||
                                  isBirthdayNear(c?.dob || "", selectedDep.startDate) ||
                                  (b.healthNote && b.healthNote !== "Khỏe mạnh")
                              );
                            }
                            return true;
                          })
                          .map((b) => {
                            const c = customerMap.get(b.customerId);
                            const nearBd = isBirthdayNear(c?.dob || "", selectedDep.startDate);
                            return (
                              <tr key={b.id} className="hover:bg-stone-bg/30">
                                <td className="px-3 py-3">
                                  <p className="font-bold text-bark">
                                    {c?.fullName}{" "}
                                    <span className="text-xs font-normal text-sage">({b.bookingCode})</span>
                                  </p>
                                  <p className="text-xs text-sage">
                                    {c?.phone} · Sale: {b.saleName}
                                  </p>
                                </td>
                                <td className="px-3 py-3 text-xs">
                                  <p className="font-mono font-semibold">{c?.idCardNumber || "Chưa có CCCD"}</p>
                                  <p className="text-sage">
                                    {c?.gender === "male" ? "Nam" : "Nữ"} · {c?.dob || "—"}
                                  </p>
                                </td>
                                <td className="px-3 py-3 text-xs">
                                  <p className="font-semibold text-bark">{b.pickupPointName}</p>
                                  <p className="text-sage">
                                    {b.transportMode === "self_travel" ? "Tự túc" : "Đi cùng xe"}
                                  </p>
                                </td>
                                <td className="px-3 py-3 text-xs">
                                  {(b.dietaryNote || c?.dietaryNote) && (
                                    <span className="mr-1 inline-block rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                                      {b.dietaryNote || c?.dietaryNote}
                                    </span>
                                  )}
                                  {nearBd && (
                                    <span className="mr-1 inline-block rounded bg-pink-100 px-2 py-0.5 font-bold text-pink-800">
                                      Sinh nhật
                                    </span>
                                  )}
                                  <p className="mt-0.5 text-sage">{b.healthNote || c?.healthStatus}</p>
                                </td>
                                <td className="px-3 py-3 text-xs">
                                  <p className="font-bold text-emerald-700">Đã trả: {formatVnd(b.paidVnd)}</p>
                                  {b.remainingVnd > 0 && (
                                    <p className="font-bold text-ember">Thiếu: {formatVnd(b.remainingVnd)}</p>
                                  )}
                                </td>
                                <td className="px-3 py-3 text-xs">
                                  <p className={b.waiverSignedAt ? "font-semibold text-emerald-700" : "font-bold text-red-600"}>
                                    {b.waiverSignedAt ? "✓ Đã ký E-Waiver" : "✗ Chưa ký E-Waiver"}
                                  </p>
                                  <p className="mt-0.5 text-sage">
                                    Điểm danh: <strong>{b.checkinStatus}</strong>
                                  </p>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* INNER TAB 2: EDIT LOGISTICS */}
              {depModalTab === "logistics" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleUpdateDep(selectedDep.id, editDepForm);
                  }}
                  className="mt-4 space-y-4"
                >
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="text-xs font-semibold text-sage">Trạng thái chuyến</label>
                      <select
                        value={editDepForm.status}
                        onChange={(e) =>
                          setEditDepForm({ ...editDepForm, status: e.target.value as DepartureStatus })
                        }
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm font-semibold"
                      >
                        <option value="open">Đang mở bán / Sắp đi</option>
                        <option value="in_progress">Đang đi trên núi</option>
                        <option value="completed">Đã hoàn thành</option>
                        <option value="cancelled">Đã hủy</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Min khách</label>
                      <input
                        type="number"
                        value={editDepForm.minGuests}
                        onChange={(e) => setEditDepForm({ ...editDepForm, minGuests: Number(e.target.value) })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Max khách</label>
                      <input
                        type="number"
                        value={editDepForm.maxGuests}
                        onChange={(e) => setEditDepForm({ ...editDepForm, maxGuests: Number(e.target.value) })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Nhà xe / Biển số</label>
                      <input
                        value={editDepForm.vehicleInfo}
                        onChange={(e) => setEditDepForm({ ...editDepForm, vehicleInfo: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Tên tài xế</label>
                      <input
                        value={editDepForm.driverName}
                        onChange={(e) => setEditDepForm({ ...editDepForm, driverName: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">SĐT tài xế</label>
                      <input
                        value={editDepForm.driverPhone}
                        onChange={(e) => setEditDepForm({ ...editDepForm, driverPhone: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Trưởng Porter</label>
                      <input
                        value={editDepForm.porterLeaderName}
                        onChange={(e) => setEditDepForm({ ...editDepForm, porterLeaderName: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">SĐT Porter</label>
                      <input
                        value={editDepForm.porterLeaderPhone}
                        onChange={(e) => setEditDepForm({ ...editDepForm, porterLeaderPhone: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Số lượng Porter</label>
                      <input
                        type="number"
                        value={editDepForm.porterCount}
                        onChange={(e) => setEditDepForm({ ...editDepForm, porterCount: Number(e.target.value) })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-sage">Thông tin Lán nghỉ / Homestay</label>
                      <input
                        value={editDepForm.campInfo}
                        onChange={(e) => setEditDepForm({ ...editDepForm, campInfo: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-sage">Link nhóm Zalo đoàn</label>
                      <input
                        value={editDepForm.zaloGroupUrl}
                        onChange={(e) => setEditDepForm({ ...editDepForm, zaloGroupUrl: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-forest-dark px-5 py-2.5 text-sm font-bold text-white hover:bg-moss"
                    >
                      <Save className="h-4 w-4" /> Lưu thông tin Hậu cần
                    </button>
                  </div>
                </form>
              )}

              {/* INNER TAB 3: P&L & EXPENSES */}
              {depModalTab === "pnl" && (
                <div className="mt-4 grid gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-stone-border bg-stone-bg/40 p-5">
                    <h4 className="font-serif text-lg font-bold text-bark">Tổng hợp Lãi / Lỗ (P&L)</h4>
                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Doanh thu thuần ({selectedStats.bks.length} khách):</span>
                        <strong className="text-forest-dark">{formatVnd(selectedStats.revenue)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Chi phí Xe/Porter/Lán/Ăn ({selectedDep.expenses.length} mục):</span>
                        <span>-{formatVnd(selectedStats.approvedExpenses)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Lương & Phụ cấp Leader:</span>
                        <span>-{formatVnd(selectedStats.leaderSalary)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hoa hồng Sale/CTV (~4%):</span>
                        <span>-{formatVnd(selectedStats.saleCommission)}</span>
                      </div>
                      <div className="flex justify-between border-t border-stone-border pt-2.5 text-base font-extrabold">
                        <span>Lãi gộp thực tế:</span>
                        <span className={selectedStats.grossProfit >= 0 ? "text-emerald-700" : "text-red-600"}>
                          {formatVnd(selectedStats.grossProfit)}
                        </span>
                      </div>
                    </div>

                    <h5 className="mt-5 text-xs font-bold uppercase text-sage">Danh sách khoản chi</h5>
                    <div className="mt-2 space-y-2">
                      {selectedDep.expenses.map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center justify-between rounded-xl border border-stone-border bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-bark">{e.description}</p>
                            <p className="text-sage">
                              {e.paidBy === "company" ? "Công ty chi" : `Leader ${e.leaderName} chi hộ`} · {e.status}
                            </p>
                          </div>
                          <strong className="text-forest-dark">{formatVnd(e.amountVnd)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-stone-border p-5">
                    <h4 className="font-serif text-lg font-bold text-bark">Thêm chi phí công ty</h4>
                    <div className="mt-3 space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-sage">Hạng mục</label>
                        <select
                          value={expCat}
                          onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                          className="mt-1 w-full rounded-xl border border-stone-border bg-white px-3 py-2 text-sm"
                        >
                          <option value="vehicle">Thuê xe</option>
                          <option value="porter">Porter</option>
                          <option value="camp_food">Lán & Ăn uống</option>
                          <option value="permit_insurance">Bảo hiểm & Biên phòng</option>
                          <option value="medal">Huy chương</option>
                          <option value="other">Chi khác</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-sage">Số tiền (VNĐ)</label>
                        <input
                          type="number"
                          placeholder="VD: 3500000"
                          value={expAmount || ""}
                          onChange={(e) => setExpAmount(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-stone-border bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-sage">Mô tả chi tiết</label>
                        <input
                          placeholder="VD: Thuê xe 16 chỗ khứ hồi..."
                          value={expDesc}
                          onChange={(e) => setExpDesc(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-stone-border bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        onClick={() => handleAddCompanyExpense(selectedDep.id)}
                        className="w-full rounded-xl bg-forest-dark py-2.5 text-sm font-bold text-white hover:bg-moss"
                      >
                        + Ghi nhận vào P&L chuyến
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. CUSTOMERS & LEADS (GỘP CRM 360° + LEAD PIPELINE)
  // =========================================================================
  if (mode === "customers_leads") {
    const filteredCustomers = ops.customers.filter((c) => {
      const q = crmQuery.trim().toLowerCase();
      if (
        q &&
        !c.fullName.toLowerCase().includes(q) &&
        !c.phone.includes(q) &&
        !c.idCardNumber.includes(q)
      ) {
        return false;
      }
      if (crmSaleFilter !== "all" && c.assignedSaleId !== crmSaleFilter) return false;
      if (crmTierFilter !== "all" && c.tier !== crmTierFilter) return false;
      if (crmTourFilter !== "all" && !c.pastTrips.some((t) => t.tourSlug === crmTourFilter)) {
        return false;
      }
      if (crmMonthFilter && !c.pastTrips.some((t) => t.date.startsWith(crmMonthFilter))) {
        return false;
      }
      return true;
    });

    const selectedCust = selectedCustomerId ? customerMap.get(selectedCustomerId) || null : null;
    const selectedCustBookings = selectedCust
      ? ops.bookings.filter((b) => b.customerId === selectedCust.id)
      : [];

    const handleExportCrm = () => {
      downloadCsv(
        `crm-khach-hang-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Họ tên", "SĐT", "Giới tính", "Ngày sinh", "CCCD", "Hạng", "Số chuyến", "Các cung đã/sắp đi", "Tổng chi tiêu", "Ví bảo lưu", "Sale phụ trách"],
        filteredCustomers.map((c) => [
          c.fullName,
          c.phone,
          c.gender === "male" ? "Nam" : "Nữ",
          c.dob,
          c.idCardNumber,
          c.tier,
          c.pastTrips.length,
          c.pastTrips.map((t) => `${t.tourName} (${t.date})`).join(" | "),
          c.totalSpentVnd,
          c.creditBalanceVnd,
          c.assignedSaleName || "",
        ])
      );
      onToast("Đã xuất Excel CRM theo bộ lọc!");
    };

    return (
      <div className="space-y-5">
        <div className="flex gap-2">
          <button
            onClick={() => setCrmSubTab("customers")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              crmSubTab === "customers"
                ? "bg-forest-dark text-white"
                : "border border-stone-border bg-white text-bark"
            }`}
          >
            <Users className="h-4 w-4 text-ember" />
            CRM Khách hàng 360° ({ops.customers.length})
          </button>
          <button
            onClick={() => setCrmSubTab("leads")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              crmSubTab === "leads"
                ? "bg-forest-dark text-white"
                : "border border-stone-border bg-white text-bark"
            }`}
          >
            <Inbox className="h-4 w-4 text-ember" />
            Lead hỏi tour & Phân bổ Sale ({ops.leads.length})
          </button>
        </div>

        {crmSubTab === "customers" ? (
          <>
            <div className="rounded-3xl border border-stone-border bg-white p-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <div className="relative xl:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sage" />
                  <input
                    value={crmQuery}
                    onChange={(e) => setCrmQuery(e.target.value)}
                    placeholder="Tìm tên, SĐT, CCCD..."
                    className="w-full rounded-xl border border-stone-border bg-stone-bg/40 py-2 pl-9 pr-3 text-sm outline-none"
                  />
                </div>
                <select
                  value={crmTourFilter}
                  onChange={(e) => setCrmTourFilter(e.target.value)}
                  className="rounded-xl border border-stone-border bg-stone-bg/40 px-3 py-2 text-sm"
                >
                  <option value="all">Cung đường (Tất cả)</option>
                  {ops.tours.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <input
                  type="month"
                  value={crmMonthFilter}
                  onChange={(e) => setCrmMonthFilter(e.target.value)}
                  className="rounded-xl border border-stone-border bg-stone-bg/40 px-3 py-2 text-sm"
                />
                <select
                  value={crmSaleFilter}
                  onChange={(e) => setCrmSaleFilter(e.target.value)}
                  className="rounded-xl border border-stone-border bg-stone-bg/40 px-3 py-2 text-sm"
                >
                  <option value="all">Sale (Tất cả)</option>
                  {salesUsers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <select
                    value={crmTierFilter}
                    onChange={(e) => setCrmTierFilter(e.target.value)}
                    className="flex-1 rounded-xl border border-stone-border bg-stone-bg/40 px-2.5 py-2 text-sm"
                  >
                    <option value="all">Hạng TV</option>
                    <option value="newbie">Mới</option>
                    <option value="explorer">Explorer</option>
                    <option value="summit">Summit</option>
                    <option value="legend">Legend</option>
                  </select>
                  <button
                    onClick={handleExportCrm}
                    className="inline-flex items-center gap-1 rounded-xl bg-forest-dark px-3.5 py-2 text-xs font-bold text-white hover:bg-moss"
                    title="Xuất Excel"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-sage">
                Hiển thị <strong>{filteredCustomers.length}</strong> / {ops.customers.length} khách hàng.
              </p>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-stone-border bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-bg text-xs uppercase text-sage">
                  <tr>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Hạng & Sale</th>
                    <th className="px-4 py-3">Lịch sử Cung & Ngày đi</th>
                    <th className="px-4 py-3">Tổng chi tiêu / Bảo lưu</th>
                    <th className="px-4 py-3 text-right">Hồ sơ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border">
                  {filteredCustomers.map((c) => {
                    const tb = tierBadge(c.tier);
                    return (
                      <tr key={c.id} className="hover:bg-stone-bg/30">
                        <td className="px-4 py-3">
                          <p className="font-bold text-bark">{c.fullName}</p>
                          <p className="text-xs text-sage">
                            {c.phone} · {c.gender === "male" ? "Nam" : "Nữ"} · {c.dob || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${tb.cls}`}>
                            {tb.label}
                          </span>
                          <p className="mt-1 text-xs text-sage">Sale: {c.assignedSaleName || "—"}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {c.pastTrips.length === 0 ? (
                              <span className="text-xs text-sage">Chưa có chuyến</span>
                            ) : (
                              c.pastTrips.map((t, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-lg bg-stone-bg px-2.5 py-0.5 text-xs font-medium text-bark"
                                >
                                  {t.tourName.split("—")[0].trim()} ({t.date})
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <p className="font-bold text-forest-dark">{formatVnd(c.totalSpentVnd)}</p>
                          {c.creditBalanceVnd > 0 && (
                            <p className="text-xs font-semibold text-ember">
                              Bảo lưu: {formatVnd(c.creditBalanceVnd)}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedCustomerId(c.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-stone-border px-3.5 py-1.5 text-xs font-bold text-forest-dark hover:bg-forest-dark hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" /> 360°
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          /* LEAD PIPELINE OVERVIEW + REASSIGN SALE */
          <div className="overflow-x-auto rounded-3xl border border-stone-border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-bg text-xs uppercase text-sage">
                <tr>
                  <th className="px-4 py-3">Khách hỏi tour</th>
                  <th className="px-4 py-3">Cung / SL / Nguồn</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Phân công Sale</th>
                  <th className="px-4 py-3">Ghi chú gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border">
                {ops.leads.map((l) => (
                  <tr key={l.id} className="hover:bg-stone-bg/30">
                    <td className="px-4 py-3">
                      <p className="font-bold text-bark">{l.customerName}</p>
                      <p className="text-xs text-sage">{l.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-bark">{l.tourName || l.tourSlug}</p>
                      <p className="text-sage">
                        {l.guestCount} khách · Nguồn: <strong className="uppercase">{l.source}</strong>
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-stone-bg px-2.5 py-1 text-xs font-bold uppercase text-forest-dark">
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={l.assignedSaleId || ""}
                        onChange={(e) => handleReassignLead(l.id, e.target.value)}
                        className="rounded-xl border border-stone-border bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="">-- Chưa phân --</option>
                        {salesUsers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-sage">
                      {l.notes[0]?.content || "Chưa có ghi chú"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* CUSTOMER 360 MODAL */}
        {selectedCust && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between border-b border-stone-border pb-4">
                <div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tierBadge(selectedCust.tier).cls}`}>
                    {tierBadge(selectedCust.tier).label}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-bold text-bark">
                    {selectedCust.fullName}
                  </h3>
                  <p className="text-sm text-sage">
                    {selectedCust.phone} · {selectedCust.email || "Chưa có email"} · Sale:{" "}
                    <strong>{selectedCust.assignedSaleName || "—"}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedCustomerId(null)}
                  className="rounded-full bg-stone-bg p-2"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid gap-3 rounded-2xl bg-stone-bg/50 p-4 text-sm sm:grid-cols-2">
                <div><strong>CCCD:</strong> {selectedCust.idCardNumber || "—"}</div>
                <div><strong>Ngày sinh:</strong> {selectedCust.dob || "—"} ({selectedCust.gender === "male" ? "Nam" : "Nữ"})</div>
                <div><strong>Địa chỉ:</strong> {selectedCust.address || "—"}</div>
                <div><strong>Tên huy chương:</strong> {selectedCust.defaultMedalName || "—"}</div>
                <div><strong>Liên hệ khẩn cấp:</strong> {selectedCust.emergencyContactName} ({selectedCust.emergencyContactPhone})</div>
                <div><strong>Y tế / Ăn chay:</strong> {selectedCust.healthStatus} {selectedCust.dietaryNote ? `· ${selectedCust.dietaryNote}` : ""}</div>
                <div><strong>Tổng chi tiêu:</strong> <span className="font-bold text-forest-dark">{formatVnd(selectedCust.totalSpentVnd)}</span></div>
                <div><strong>Ví bảo lưu:</strong> <span className="font-bold text-ember">{formatVnd(selectedCust.creditBalanceVnd)}</span></div>
              </div>

              <h4 className="mt-5 text-sm font-bold text-bark">
                Lịch sử toàn bộ chuyến đi ({selectedCustBookings.length} đơn)
              </h4>
              <div className="mt-2 space-y-2">
                {selectedCustBookings.map((b) => {
                  const d = departureMap.get(b.departureId);
                  return (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-border p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-bold text-bark">
                          {d?.tourName} ({d?.startDate} → {d?.endDate})
                        </p>
                        <p className="text-xs text-sage">
                          Mã: {b.bookingCode} · Sale: {b.saleName} · Đón: {b.pickupPointName} · Điểm danh: {b.checkinStatus}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-700">Đã trả: {formatVnd(b.paidVnd)}</p>
                        <p className="text-xs text-sage">Trạng thái: {b.status}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 4. TEAMS (GỘP ĐỘI NGŨ SALE & LEADER + CHỈNH SỬA HỒ SƠ TRỰC TIẾP)
  // =========================================================================
  if (mode === "teams") {
    const selectedStaff = selectedStaffId
      ? ops.users.find((u) => u.id === selectedStaffId) || null
      : null;

    return (
      <div className="space-y-5">
        <div className="flex gap-2">
          <button
            onClick={() => setTeamSubTab("sales")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              teamSubTab === "sales"
                ? "bg-forest-dark text-white"
                : "border border-stone-border bg-white text-bark"
            }`}
          >
            <Briefcase className="h-4 w-4 text-ember" />
            Đội ngũ Sale ({salesUsers.length})
          </button>
          <button
            onClick={() => setTeamSubTab("leaders")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              teamSubTab === "leaders"
                ? "bg-forest-dark text-white"
                : "border border-stone-border bg-white text-bark"
            }`}
          >
            <Compass className="h-4 w-4 text-ember" />
            Đội ngũ Leader ({leaderUsers.length})
          </button>
        </div>

        {teamSubTab === "sales" ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {salesUsers.map((s) => {
              const myLeads = ops.leads.filter((l) => l.assignedSaleId === s.id);
              const myBks = activeBookings.filter((b) => b.saleId === s.id);
              const revenue = myBks.reduce((sum, b) => sum + b.totalPayableVnd, 0);
              const commission = Math.round(revenue * (s.commissionRate || 0.04));
              const kpiPct =
                s.monthlyKpiVnd > 0 ? Math.min(100, Math.round((revenue / s.monthlyKpiVnd) * 100)) : 0;

              return (
                <div key={s.id} className="rounded-3xl border border-stone-border bg-white p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-lg font-bold text-bark">{s.fullName}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            s.isActive ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                          }`}
                        >
                          {s.isActive ? "Đang làm" : "Khóa"}
                        </span>
                      </div>
                      <p className="text-xs text-sage">
                        @{s.username} · {s.phone}
                      </p>
                    </div>
                    <button
                      onClick={() => openStaffModal(s)}
                      className="inline-flex items-center gap-1 rounded-full bg-forest-dark px-3.5 py-1.5 text-xs font-bold text-white hover:bg-moss"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Hồ sơ & Sửa
                    </button>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-sage">KPI ({formatVnd(s.monthlyKpiVnd)})</span>
                      <strong className="text-forest-dark">{kpiPct}%</strong>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-bg">
                      <div className="h-full rounded-full bg-ember" style={{ width: `${kpiPct}%` }} />
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl bg-stone-bg/50 p-3.5 text-sm">
                    <div>
                      <span className="text-xs text-sage">Doanh số:</span>
                      <p className="font-bold text-forest-dark">{formatVnd(revenue)}</p>
                    </div>
                    <div>
                      <span className="text-xs text-sage">Hoa hồng ({Math.round((s.commissionRate || 0.04) * 100)}%):</span>
                      <p className="font-bold text-ember">{formatVnd(commission)}</p>
                    </div>
                    <div>
                      <span className="text-xs text-sage">Đơn chốt:</span>
                      <p className="font-bold">{myBks.length} đơn</p>
                    </div>
                    <div>
                      <span className="text-xs text-sage">Lead đang chăm:</span>
                      <p className="font-bold">{myLeads.length} lead</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-sage">
                    NH: <strong>{s.bankInfo || "Chưa cập nhật"}</strong>
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {leaderUsers.map((l) => {
              const myDeps = ops.departures.filter((d) =>
                d.leaders.some((x) => x.leaderId === l.id)
              );
              const liveNow = myDeps.filter((d) => d.runtimePhase === "in_progress");
              const upcoming = myDeps.filter((d) => d.runtimePhase === "upcoming");
              const completed = myDeps.filter((d) => d.runtimePhase === "completed");
              const totalPay = myDeps.reduce((sum, d) => {
                const a = d.leaders.find((x) => x.leaderId === l.id);
                return sum + (a ? a.baseSalaryVnd + a.allowanceVnd + a.bonusTipVnd : 0);
              }, 0);

              return (
                <div key={l.id} className="rounded-3xl border border-stone-border bg-white p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-serif text-lg font-bold text-bark">{l.fullName}</span>
                        <span className="rounded-full bg-forest-dark px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                          {l.leaderLevel || "sup"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-sage">
                        {l.phone} · {l.address || "—"}
                      </p>
                    </div>
                    <button
                      onClick={() => openStaffModal(l)}
                      className="inline-flex items-center gap-1 rounded-full bg-forest-dark px-3.5 py-1.5 text-xs font-bold text-white hover:bg-moss"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Lịch & Sửa
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-bark">
                    <span className="text-sage">Sở trường:</span>{" "}
                    <strong>{l.specialtyTours || "Đa cung"}</strong>
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-stone-bg/50 p-3 text-center">
                    <div>
                      <p className="text-xl font-extrabold text-emerald-700">{liveNow.length}</p>
                      <p className="text-xs text-sage">Đang đi</p>
                    </div>
                    <div>
                      <p className="text-xl font-extrabold text-amber-700">{upcoming.length}</p>
                      <p className="text-xs text-sage">Sắp dẫn</p>
                    </div>
                    <div>
                      <p className="text-xl font-extrabold text-bark">{completed.length}</p>
                      <p className="text-xs text-sage">Đã xong</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-sage">Tổng công & thưởng:</span>
                    <strong className="text-forest-dark">{formatVnd(totalPay)}</strong>
                  </div>
                  <p className="mt-1 text-xs text-sage">
                    NH: <strong>{l.bankInfo || "Chưa cập nhật"}</strong>
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* STAFF DETAIL & EDIT MODAL (BOTH SALE & LEADER) */}
        {selectedStaff && editStaffForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
            <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between border-b border-stone-border pb-4">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-bark">
                    {roleLabel(selectedStaff.role)}: {selectedStaff.fullName}
                  </h3>
                  <p className="text-sm text-sage">
                    @{selectedStaff.username} · Tham gia: {selectedStaff.joinedAt || "—"}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedStaffId(null)}
                  className="rounded-full bg-stone-bg p-2"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveStaffProfile} className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="text-xs font-semibold text-sage">Họ tên</label>
                    <input
                      value={editStaffForm.fullName}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, fullName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Số điện thoại</label>
                    <input
                      value={editStaffForm.phone}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, phone: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Email</label>
                    <input
                      value={editStaffForm.email}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, email: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">CCCD</label>
                    <input
                      value={editStaffForm.idCardNumber}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, idCardNumber: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Tài khoản Ngân hàng</label>
                    <input
                      value={editStaffForm.bankInfo}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, bankInfo: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-sage">Đặt lại mật khẩu mới (để trống nếu giữ nguyên)</label>
                    <input
                      type="password"
                      value={editStaffForm.password}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, password: e.target.value })}
                      placeholder="Tối thiểu 6 ký tự"
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  {selectedStaff.role === "sale" && (
                    <>
                      <div>
                        <label className="text-xs font-semibold text-sage">KPI Tháng (VNĐ)</label>
                        <input
                          type="number"
                          value={editStaffForm.monthlyKpiVnd}
                          onChange={(e) =>
                            setEditStaffForm({ ...editStaffForm, monthlyKpiVnd: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-sage">Tỷ lệ hoa hồng (VD: 0.05 = 5%)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editStaffForm.commissionRate}
                          onChange={(e) =>
                            setEditStaffForm({ ...editStaffForm, commissionRate: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                        />
                      </div>
                    </>
                  )}
                  {selectedStaff.role === "leader" && (
                    <>
                      <div>
                        <label className="text-xs font-semibold text-sage">Cấp bậc Leader</label>
                        <select
                          value={editStaffForm.leaderLevel}
                          onChange={(e) =>
                            setEditStaffForm({ ...editStaffForm, leaderLevel: e.target.value as LeaderLevel })
                          }
                          className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                        >
                          <option value="main">Leader Chính (Main)</option>
                          <option value="sup">Leader Phụ (Sup)</option>
                          <option value="trainee">Tập sự</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-semibold text-sage">Cung đường sở trường</label>
                        <input
                          value={editStaffForm.specialtyTours}
                          onChange={(e) =>
                            setEditStaffForm({ ...editStaffForm, specialtyTours: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                        />
                      </div>
                    </>
                  )}
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="text-xs font-semibold text-sage">Ghi chú quản lý</label>
                    <input
                      value={editStaffForm.notes}
                      onChange={(e) => setEditStaffForm({ ...editStaffForm, notes: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-dark px-5 py-2 text-sm font-bold text-white hover:bg-moss"
                  >
                    <Save className="h-4 w-4" /> Lưu cập nhật hồ sơ
                  </button>
                </div>
              </form>

              {/* History list */}
              <div className="mt-6 border-t border-stone-border pt-4">
                {selectedStaff.role === "sale" ? (
                  <>
                    <h4 className="text-sm font-bold text-bark">
                      Danh sách Đơn hàng đã chốt ({ops.bookings.filter((b) => b.saleId === selectedStaff.id).length})
                    </h4>
                    <div className="mt-2 space-y-2">
                      {ops.bookings
                        .filter((b) => b.saleId === selectedStaff.id)
                        .map((b) => {
                          const c = customerMap.get(b.customerId);
                          const d = departureMap.get(b.departureId);
                          return (
                            <div
                              key={b.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-border p-3 text-xs"
                            >
                              <div>
                                <p className="font-bold text-bark">
                                  {c?.fullName} ({c?.phone}) — {b.bookingCode}
                                </p>
                                <p className="text-sage">
                                  {d?.tourShortName} ({d?.startDate}) · {b.status}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-forest-dark">{formatVnd(b.totalPayableVnd)}</p>
                                <p className="text-ember">Thiếu: {formatVnd(b.remainingVnd)}</p>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </>
                ) : (
                  <>
                    <h4 className="text-sm font-bold text-bark">Lịch dẫn tour & Công lương</h4>
                    <div className="mt-2 space-y-2">
                      {ops.departures
                        .filter((d) => d.leaders.some((x) => x.leaderId === selectedStaff.id))
                        .map((d) => {
                          const a = d.leaders.find((x) => x.leaderId === selectedStaff.id)!;
                          const badge = phaseBadge(d.runtimePhase);
                          return (
                            <div
                              key={d.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-border p-3 text-xs"
                            >
                              <div>
                                <span className={`mr-2 rounded-full border px-2 py-0.5 font-bold ${badge.cls}`}>
                                  {badge.label}
                                </span>
                                <strong className="text-bark">{d.tourName}</strong>
                                <p className="mt-1 text-sage">
                                  {d.startDate} → {d.endDate} · Vai trò: <strong className="uppercase">{a.tripRole}</strong>
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-forest-dark">
                                  {formatVnd(a.baseSalaryVnd + a.allowanceVnd + a.bonusTipVnd)}
                                </p>
                                <p className="text-sage">{a.payrollStatus}</p>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. FINANCE (DUYỆT THU/CHI + P&L + BẢNG LƯƠNG XUẤT EXCEL)
  // =========================================================================
  if (mode === "finance") {
    const pendingPayments = ops.payments.filter((p) => p.status === "pending");
    const pendingExpenses = ops.departures.flatMap((d) =>
      d.expenses
        .filter((e) => e.status === "pending")
        .map((e) => ({ ...e, tourShortName: d.tourShortName, startDate: d.startDate }))
    );

    const payrollRows = [
      ...leaderUsers.map((l) => {
        const trips = ops.departures.filter((d) => d.leaders.some((x) => x.leaderId === l.id));
        const total = trips.reduce((s, d) => {
          const a = d.leaders.find((x) => x.leaderId === l.id);
          return s + (a ? a.baseSalaryVnd + a.allowanceVnd + a.bonusTipVnd : 0);
        }, 0);
        return {
          name: l.fullName,
          role: `Leader (${l.leaderLevel || "sup"})`,
          detail: `${trips.length} chuyến dẫn`,
          amount: total,
          bank: l.bankInfo || "Chưa có",
        };
      }),
      ...salesUsers.map((s) => {
        const bks = activeBookings.filter((b) => b.saleId === s.id);
        const rev = bks.reduce((sum, b) => sum + b.totalPayableVnd, 0);
        const comm = Math.round(rev * (s.commissionRate || 0.04));
        return {
          name: s.fullName,
          role: "Sale / CSKH",
          detail: `${bks.length} đơn · DS ${formatVnd(rev)}`,
          amount: comm,
          bank: s.bankInfo || "Chưa có",
        };
      }),
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "approvals", label: `Duyệt Thu / Chi (${pendingPayments.length + pendingExpenses.length})` },
            { id: "pnl", label: "P&L & Quyết toán Chuyến" },
            { id: "payroll", label: "Bảng lương & Hoa hồng" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFinSubTab(t.id as typeof finSubTab)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${
                finSubTab === t.id
                  ? "bg-forest-dark text-white"
                  : "border border-stone-border bg-white text-bark"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {finSubTab === "approvals" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-stone-border bg-white p-6">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-bark">
                <Wallet className="h-5 w-5 text-ember" />
                Giao dịch thanh toán chờ duyệt ({pendingPayments.length})
              </h3>
              <div className="mt-4 space-y-3">
                {pendingPayments.length === 0 ? (
                  <p className="rounded-2xl bg-stone-bg/50 p-4 text-sm text-sage">
                    Tất cả giao dịch đã được đối soát.
                  </p>
                ) : (
                  pendingPayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/40 p-4 text-sm"
                    >
                      <div>
                        <p className="font-bold text-bark">
                          {p.customerName} ({p.bookingCode}) — {formatVnd(p.amountVnd)}
                        </p>
                        <p className="text-xs text-sage">
                          {p.tourName} · {p.type} ({p.method}) · Thu bởi: {p.collectedByStaffName}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleVerifyPayment(p.id, "verified")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Duyệt
                        </button>
                        <button
                          onClick={() => handleVerifyPayment(p.id, "rejected")}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Từ chối
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-border bg-white p-6">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-bark">
                <Receipt className="h-5 w-5 text-ember" />
                Khoản chi hộ Leader chờ duyệt ({pendingExpenses.length})
              </h3>
              <div className="mt-4 space-y-3">
                {pendingExpenses.length === 0 ? (
                  <p className="rounded-2xl bg-stone-bg/50 p-4 text-sm text-sage">
                    Không có khoản chi hộ chờ duyệt.
                  </p>
                ) : (
                  pendingExpenses.map((e) => (
                    <div
                      key={e.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-border bg-stone-bg/40 p-4 text-sm"
                    >
                      <div>
                        <p className="font-bold text-bark">
                          {e.description} — {formatVnd(e.amountVnd)}
                        </p>
                        <p className="text-xs text-sage">
                          {e.tourShortName} ({e.startDate}) · Leader: {e.leaderName || "Công ty"}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleVerifyExpense(e.id, "approved")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Duyệt
                        </button>
                        <button
                          onClick={() => handleVerifyExpense(e.id, "rejected")}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Từ chối
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {finSubTab === "pnl" && (
          <div className="overflow-x-auto rounded-3xl border border-stone-border bg-white p-6">
            <h3 className="font-serif text-xl font-bold text-bark">
              Bảng Quyết toán & Lãi/Lỗ (P&L) từng Chuyến đi
            </h3>
            <table className="mt-4 w-full text-left text-sm">
              <thead className="bg-stone-bg text-xs uppercase text-sage">
                <tr>
                  <th className="px-3 py-3">Chuyến đi</th>
                  <th className="px-3 py-3">Khách</th>
                  <th className="px-3 py-3">Doanh thu</th>
                  <th className="px-3 py-3">Tổng chi phí</th>
                  <th className="px-3 py-3">Lãi gộp</th>
                  <th className="px-3 py-3 text-right">Quyết toán</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border">
                {ops.departures.map((d) => {
                  const st = calcDepartureStats(d);
                  return (
                    <tr key={d.id}>
                      <td className="px-3 py-3">
                        <p className="font-bold text-bark">{d.tourShortName}</p>
                        <p className="text-xs text-sage">{d.startDate} → {d.endDate}</p>
                      </td>
                      <td className="px-3 py-3 font-semibold">{st.bks.length}</td>
                      <td className="px-3 py-3 font-bold text-forest-dark">{formatVnd(st.revenue)}</td>
                      <td className="px-3 py-3 text-sage">{formatVnd(st.totalCost)}</td>
                      <td className={`px-3 py-3 font-extrabold ${st.grossProfit >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                        {formatVnd(st.grossProfit)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {d.settlementStatus === "settled" ? (
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                            Đã quyết toán
                          </span>
                        ) : (
                          <button
                            onClick={() => handleUpdateDep(d.id, { settlementStatus: "settled" })}
                            className="rounded-xl bg-forest-dark px-3.5 py-1.5 text-xs font-bold text-white hover:bg-moss"
                          >
                            Chốt quyết toán
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {finSubTab === "payroll" && (
          <div className="overflow-x-auto rounded-3xl border border-stone-border bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-bark">
                  Bảng Lương Leader & Hoa hồng Sale
                </h3>
                <p className="text-xs text-sage">
                  Tổng chi trả dự kiến: <strong>{formatVnd(payrollRows.reduce((s, r) => s + r.amount, 0))}</strong>
                </p>
              </div>
              <button
                onClick={() => {
                  downloadCsv(
                    `bang-luong-verung-${new Date().toISOString().slice(0, 7)}.csv`,
                    ["Họ tên", "Vai trò", "Chi tiết công/doanh số", "Thực nhận (VNĐ)", "Tài khoản Ngân hàng"],
                    payrollRows.map((r) => [r.name, r.role, r.detail, r.amount, r.bank])
                  );
                  onToast("Đã xuất Excel Bảng lương & Hoa hồng!");
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest-dark px-4 py-2 text-xs font-bold text-white hover:bg-moss"
              >
                <Download className="h-4 w-4" /> Xuất Excel Chuyển khoản
              </button>
            </div>

            <table className="mt-4 w-full text-left text-sm">
              <thead className="bg-stone-bg text-xs uppercase text-sage">
                <tr>
                  <th className="px-3 py-3">Nhân sự</th>
                  <th className="px-3 py-3">Vai trò</th>
                  <th className="px-3 py-3">Chi tiết</th>
                  <th className="px-3 py-3">Ngân hàng</th>
                  <th className="px-3 py-3 text-right">Tổng nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border">
                {payrollRows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-3 font-bold text-bark">{r.name}</td>
                    <td className="px-3 py-3 text-xs font-semibold text-sage">{r.role}</td>
                    <td className="px-3 py-3 text-xs text-bark">{r.detail}</td>
                    <td className="px-3 py-3 font-mono text-xs text-sage">{r.bank}</td>
                    <td className="px-3 py-3 text-right font-extrabold text-forest-dark">
                      {formatVnd(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. ACCOUNTS (RBAC) & AUDIT LOG
  // =========================================================================
  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button
          onClick={() => setAccSubTab("users")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
            accSubTab === "users"
              ? "bg-forest-dark text-white"
              : "border border-stone-border bg-white text-bark"
          }`}
        >
          <Shield className="h-4 w-4 text-ember" />
          Quản lý Tài khoản ({ops.users.length})
        </button>
        <button
          onClick={() => setAccSubTab("audit")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
            accSubTab === "audit"
              ? "bg-forest-dark text-white"
              : "border border-stone-border bg-white text-bark"
          }`}
        >
          <History className="h-4 w-4 text-ember" />
          Nhật ký Hệ thống ({ops.auditLogs.length})
        </button>
      </div>

      {accSubTab === "users" ? (
        <div className="grid gap-6 xl:grid-cols-12">
          {ops.creatableRoles.length > 0 && (
            <form
              onSubmit={handleCreateAccount}
              className="rounded-3xl border border-stone-border bg-white p-6 xl:col-span-5"
            >
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-bark">
                <UserPlus className="h-5 w-5 text-ember" />
                Tạo tài khoản nhân sự mới
              </h3>
              <p className="mt-1 text-xs text-sage">
                Quyền ({roleLabel(ops.user.role)}): được tạo{" "}
                <strong>{ops.creatableRoles.map(roleLabel).join(", ")}</strong>.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-sage">Vai trò</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as StaffRole)}
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm font-semibold"
                  >
                    {ops.creatableRoles.map((r) => (
                      <option key={r} value={r}>
                        {roleLabel(r)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-sage">Tên đăng nhập *</label>
                  <input
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="vd: sale3"
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-sage">Họ và tên *</label>
                  <input
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-sage">Số điện thoại *</label>
                  <input
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-sage">Mật khẩu *</label>
                  <input
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-sage">Giới tính & Ngày sinh</label>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    <select
                      value={newGender}
                      onChange={(e) => setNewGender(e.target.value as "male" | "female")}
                      className="rounded-xl border border-stone-border px-2 py-2 text-xs"
                    >
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                    </select>
                    <input
                      type="date"
                      value={newBirthday}
                      onChange={(e) => setNewBirthday(e.target.value)}
                      className="rounded-xl border border-stone-border px-2 py-2 text-xs"
                    />
                  </div>
                </div>
                {newRole === "leader" && (
                  <div>
                    <label className="text-xs font-semibold text-sage">Cấp bậc Leader</label>
                    <select
                      value={newLeaderLevel}
                      onChange={(e) => setNewLeaderLevel(e.target.value as LeaderLevel)}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    >
                      <option value="main">Leader Chính (Main)</option>
                      <option value="sup">Leader Phụ (Sup)</option>
                      <option value="trainee">Tập sự</option>
                    </select>
                  </div>
                )}
                {newRole === "sale" && (
                  <div>
                    <label className="text-xs font-semibold text-sage">KPI tháng (VNĐ)</label>
                    <input
                      type="number"
                      value={newMonthlyKpi}
                      onChange={(e) => setNewMonthlyKpi(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-sage">Ngân hàng nhận lương</label>
                  <input
                    value={newBankInfo}
                    onChange={(e) => setNewBankInfo(e.target.value)}
                    placeholder="VD: MB Bank - 9988776655"
                    className="mt-1 w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-forest-dark py-2.5 text-sm font-bold text-white hover:bg-moss"
              >
                Tạo tài khoản
              </button>
            </form>
          )}

          <div
            className={`rounded-3xl border border-stone-border bg-white p-6 ${
              ops.creatableRoles.length > 0 ? "xl:col-span-7" : "xl:col-span-12"
            }`}
          >
            <h3 className="font-serif text-lg font-bold text-bark">Danh sách Tài khoản</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-bg text-xs uppercase text-sage">
                  <tr>
                    <th className="px-3 py-2.5">Nhân sự</th>
                    <th className="px-3 py-2.5">Vai trò</th>
                    <th className="px-3 py-2.5">Ngân hàng</th>
                    <th className="px-3 py-2.5 text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border">
                  {ops.users.map((u) => {
                    const canManage =
                      (ops.user.role === "super_admin" && u.role !== "super_admin") ||
                      (ops.user.role === "admin" &&
                        (u.role === "accountant" || u.role === "sale" || u.role === "leader"));
                    return (
                      <tr key={u.id}>
                        <td className="px-3 py-3">
                          <p className="font-bold text-bark">{u.fullName}</p>
                          <p className="text-xs text-sage">@{u.username} · {u.phone}</p>
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-stone-bg px-2.5 py-1 text-xs font-bold text-bark">
                            {roleLabel(u.role)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-sage">{u.bankInfo || "—"}</td>
                        <td className="px-3 py-3 text-right">
                          {canManage ? (
                            <button
                              onClick={() => handleToggleUser(u)}
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                                u.isActive
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-red-100 hover:text-red-700"
                                  : "bg-red-100 text-red-700 hover:bg-emerald-100 hover:text-emerald-800"
                              }`}
                            >
                              {u.isActive ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                              {u.isActive ? "Đang mở" : "Đã khóa"}
                            </button>
                          ) : (
                            <span className="text-xs text-sage">
                              {u.isActive ? "Hoạt động" : "Đã khóa"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-stone-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-serif text-lg font-bold text-bark">
              Nhật ký Thao tác Hệ thống (Audit Log — Bất biến)
            </h3>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sage" />
              <input
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Lọc theo tên, hành động..."
                className="w-full rounded-xl border border-stone-border bg-stone-bg/40 py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 max-h-[540px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-stone-bg text-xs uppercase text-sage">
                <tr>
                  <th className="px-3 py-2.5">Thời gian</th>
                  <th className="px-3 py-2.5">Người thao tác</th>
                  <th className="px-3 py-2.5">Hành động</th>
                  <th className="px-3 py-2.5">Nội dung chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border">
                {ops.auditLogs
                  .filter((l) => {
                    const q = auditSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      l.actorName.toLowerCase().includes(q) ||
                      l.action.toLowerCase().includes(q) ||
                      l.summary.toLowerCase().includes(q)
                    );
                  })
                  .map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-sage">
                        {new Date(log.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-bark">
                        {log.actorName}{" "}
                        <span className="text-xs font-normal text-sage">({log.actorRole})</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded bg-stone-bg px-2 py-0.5 font-mono text-xs font-bold text-forest-dark">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-bark">{log.summary}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
