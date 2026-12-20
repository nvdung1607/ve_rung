"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  Inbox,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  Mountain,
  Plus,
  Receipt,
  Save,
  Settings,
  Shield,
  ShoppingBag,
  Trash2,
  Trees,
  Users,
  X,
} from "lucide-react";
import type {
  ConsultationLead,
  CustomerFeedback,
  GearProduct,
  SiteSettings,
  Tour,
  TripStory,
} from "@/types";
import { formatVnd, slugify } from "@/lib/utils";
import { ImageUploaderField } from "./ImageUploaderField";
import { AdminOpsSection, type AdminOpsMode } from "@/components/ops/AdminOpsSection";

type AdminSection = AdminOpsMode | "cms";
type AdminTab = "settings" | "tours" | "products" | "stories" | "feedbacks" | "leads";

export function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [section, setSection] = useState<AdminSection>("overview");
  const [tab, setTab] = useState<AdminTab>("tours");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [tours, setTours] = useState<Tour[]>([]);
  const [products, setProducts] = useState<GearProduct[]>([]);
  const [stories, setStories] = useState<TripStory[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedback[]>([]);
  const [leads, setLeads] = useState<ConsultationLead[]>([]);

  const [selectedTourId, setSelectedTourId] = useState<string>("");
  const [selectedStoryId, setSelectedStoryId] = useState<string>("");
  const [tourSearch, setTourSearch] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/data");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      setSettings(data.settings);
      setTours(data.tours || []);
      setProducts(data.products || []);
      setStories(data.stories || []);
      setFeedbacks(data.feedbacks || []);
      setLeads(data.leads || []);
      if (data.tours?.length && !selectedTourId) setSelectedTourId(data.tours[0].id);
      if (data.stories?.length && !selectedStoryId) setSelectedStoryId(data.stories[0].id);
      setAuthenticated(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/ops/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const d = await res.json();
    if (!res.ok) {
      setLoginError(d.error || "Sai tài khoản hoặc mật khẩu");
      return;
    }
    if (
      d.user?.role !== "super_admin" &&
      d.user?.role !== "admin" &&
      d.user?.role !== "accountant"
    ) {
      setLoginError("Tài khoản Sale / Leader không có quyền vào trang Admin. Hãy đăng nhập tại /login.");
      await fetch("/api/ops/auth", { method: "DELETE" });
      return;
    }
    setPassword("");
    await loadAll();
  };

  const handleLogout = async () => {
    await Promise.all([
      fetch("/api/admin/auth", { method: "DELETE" }),
      fetch("/api/ops/auth", { method: "DELETE" }),
    ]);
    setAuthenticated(false);
  };

  const saveSection = async (section: AdminTab, data: unknown, successText: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, data }),
      });
      if (res.ok) {
        showToast(successText);
      } else {
        showToast("Lỗi khi lưu dữ liệu!");
      }
    } finally {
      setSaving(false);
    }
  };

  if (authenticated === null || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-bg">
        <Loader2 className="h-8 w-8 animate-spin text-ember" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-topo-dark px-4">
        <div className="w-full max-w-md rounded-3xl border border-stone-bg/15 bg-white p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-dark text-ember">
              <Trees className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-forest-dark">
                Quản trị Về Rừng
              </h1>
              <p className="text-xs text-sage">Đăng nhập để chỉnh sửa ảnh & dữ liệu web</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-bark">
                Tài khoản Admin (Admin Chính: admin · Admin phụ: admin2)
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-stone-border bg-stone-bg/50 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-moss"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-bark">
                Mật khẩu quản trị
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Admin Chính: verung2026 · Admin phụ: 123456"
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-moss"
                />
              </div>
            </div>
            {loginError && <p className="text-xs text-red-600">{loginError}</p>}
            <button
              type="submit"
              className="w-full rounded-full bg-ember py-3 text-sm font-semibold text-white hover:bg-ember-dark"
            >
              Đăng nhập Admin
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link href="/" className="text-xs text-sage hover:text-forest-dark">
              ← Quay lại trang chủ Về Rừng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeTour = tours.find((t) => t.id === selectedTourId) || tours[0];
  const activeStory = stories.find((s) => s.id === selectedStoryId) || stories[0];

  const updateActiveTour = (patch: Partial<Tour>) => {
    if (!activeTour) return;
    setTours((prev) => prev.map((t) => (t.id === activeTour.id ? { ...t, ...patch } : t)));
  };

  const addNewTour = () => {
    const newId = `tour-${Date.now()}`;
    const newTour: Tour = {
      id: newId,
      slug: `cung-moi-${Date.now().toString().slice(-4)}`,
      name: "Cung đường mới",
      subtitle: "Hành trình mới cùng Về Rừng",
      elevationM: 2500,
      durationLabel: "2N2Đ",
      durationDays: 2,
      difficultyScore: 6,
      difficultyLevel: "vua-suc",
      difficultyCategories: ["vua-suc"],
      priceVnd: 2700000,
      originalPriceVnd: null,
      depositPercent: 50,
      maxGuests: 12,
      distanceKm: 16,
      region: "Tây Bắc",
      coordinates: { lat: 22.3, lon: 103.8 },
      badges: ["Tour mới"],
      listedOnHomepage: true,
      in3DExplorer: false,
      weatherPeakSlug: null,
      coverImage:
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80",
      gallery: [],
      description: "",
      leaderNote: "",
    };
    setTours((prev) => [newTour, ...prev]);
    setSelectedTourId(newId);
  };

  const deleteActiveTour = () => {
    if (!activeTour) return;
    const next = tours.filter((t) => t.id !== activeTour.id);
    setTours(next);
    setSelectedTourId(next[0]?.id || "");
  };

  const updateActiveStory = (patch: Partial<TripStory>) => {
    if (!activeStory) return;
    setStories((prev) =>
      prev.map((s) => (s.id === activeStory.id ? { ...s, ...patch } : s))
    );
  };

  const addNewStory = () => {
    const id = `story-${Date.now()}`;
    const story: TripStory = {
      id,
      slug: `nhat-ky-${Date.now().toString().slice(-4)}`,
      tourSlug: tours[0]?.slug || "",
      tourName: tours[0]?.name || "Về Rừng",
      title: "Nhật ký chuyến đi mới",
      tripDate: new Date().toISOString().slice(0, 10),
      weatherSummary: "Trời đẹp, nắng nhẹ",
      guestCount: 10,
      coverImage:
        "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80",
      summary: "Tóm tắt ngắn về chuyến đi...",
      content: "Nội dung chi tiết chuyến đi...",
      gallery: [],
      featured: true,
    };
    setStories((prev) => [story, ...prev]);
    setSelectedStoryId(id);
  };

  const addNewFeedback = () => {
    const fb: CustomerFeedback = {
      id: `fb-${Date.now()}`,
      authorName: "Khách hàng mới",
      tourSlug: tours[0]?.slug || "",
      tourName: tours[0]?.name || "Về Rừng",
      tripDate: `Tháng ${new Date().getMonth() + 1}/${new Date().getFullYear()}`,
      rating: 5,
      quote: "Cảm nhận tuyệt vời cùng team Về Rừng...",
      photos: [],
      source: "facebook",
      featured: true,
    };
    setFeedbacks((prev) => [fb, ...prev]);
  };

  const filteredTours = tours.filter(
    (t) =>
      t.name.toLowerCase().includes(tourSearch.toLowerCase()) ||
      t.region.toLowerCase().includes(tourSearch.toLowerCase())
  );

  const navGroups: {
    groupLabel: string;
    items: { id: AdminSection; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[];
  }[] = [
    {
      groupLabel: "ĐIỀU HÀNH TOUR",
      items: [
        { id: "overview", label: "Tổng quan", desc: "KPI & cảnh báo", icon: LayoutDashboard },
        { id: "departures", label: "Chuyến đi", desc: "Đang đi · Sắp tới · Xuất file", icon: Calendar },
        { id: "customers_leads", label: "Khách hàng & Lead", desc: "CRM 360° · Phân bổ Sale", icon: Users },
      ],
    },
    {
      groupLabel: "NHÂN SỰ & PHÂN QUYỀN",
      items: [
        { id: "teams", label: "Đội ngũ Sale & Leader", desc: "Hồ sơ · KPI · Lịch dẫn", icon: Briefcase },
        { id: "accounts", label: "Tài khoản & Audit Log", desc: "RBAC · Nhật ký hệ thống", icon: Shield },
      ],
    },
    {
      groupLabel: "TÀI CHÍNH",
      items: [
        { id: "finance", label: "Tài chính & Lương", desc: "Duyệt bill · P&L · Bảng lương", icon: Receipt },
      ],
    },
    {
      groupLabel: "WEBSITE",
      items: [
        { id: "cms", label: "Quản trị Website", desc: "Tours · Đồ trek · Nhật ký · Web", icon: Globe },
      ],
    },
  ];

  const activeNavItem = navGroups
    .flatMap((g) => g.items)
    .find((i) => i.id === section);

  return (
    <div className="min-h-screen bg-stone-bg">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-forest-dark text-white">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen((v) => !v)}
              className="inline-flex rounded-xl bg-white/10 p-2 text-white lg:hidden"
              aria-label="Mở menu quản trị"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember text-white">
              <Trees className="h-5 w-5" />
            </span>
            <div>
              <span className="block font-serif text-base font-bold leading-none sm:text-lg">
                Về Rừng Admin
              </span>
              <span className="hidden text-[11px] text-white/65 sm:block">
                Hệ thống Vận hành & Quản trị Doanh nghiệp
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {toast && (
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 sm:inline-flex">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {toast}
              </span>
            )}
            <Link
              href="/leader"
              className="hidden rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold hover:border-ember md:inline-flex"
            >
              Leader
            </Link>
            <Link
              href="/sale"
              className="hidden rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold hover:border-ember md:inline-flex"
            >
              Sale
            </Link>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-xs hover:border-ember"
            >
              Web
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs hover:bg-red-500/80"
            >
              <LogOut className="h-3.5 w-3.5" />
              Thoát
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-2xl bg-forest-dark px-4 py-3 text-sm font-semibold text-white shadow-xl sm:hidden">
          {toast}
        </div>
      )}

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Mobile Sidebar Backdrop */}
        {mobileNavOpen && (
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          />
        )}

        {/* Grouped Left Sidebar (Desktop fixed, Mobile slide-over) */}
        <aside
          className={`fixed inset-y-16 left-0 z-40 w-72 shrink-0 overflow-y-auto border-r border-stone-border bg-white p-4 transition-transform lg:static lg:inset-auto lg:w-64 lg:translate-x-0 ${
            mobileNavOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
          }`}
        >
          <nav className="space-y-6">
            {navGroups.map((group) => (
              <div key={group.groupLabel}>
                <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-sage">
                  {group.groupLabel}
                </p>
                <div className="mt-2 space-y-1">
                  {group.items.map((item) => {
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSection(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                          active
                            ? "bg-forest-dark text-white shadow-sm"
                            : "text-bark hover:bg-stone-bg"
                        }`}
                      >
                        <item.icon
                          className={`h-4 w-4 shrink-0 ${active ? "text-ember" : "text-sage"}`}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold leading-tight">{item.label}</p>
                          <p
                            className={`truncate text-[11px] ${
                              active ? "text-white/70" : "text-sage"
                            }`}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {/* Section Header */}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-stone-border pb-4">
              <div>
                <h1 className="font-serif text-2xl font-bold text-forest-dark sm:text-3xl">
                  {activeNavItem?.label}
                </h1>
                <p className="mt-0.5 text-sm text-sage">{activeNavItem?.desc}</p>
              </div>
            </div>

            {/* ENTERPRISE OPS SECTIONS */}
            {section !== "cms" && (
              <AdminOpsSection
                mode={section}
                onToast={showToast}
                onNavigateMode={(target) => setSection(target)}
              />
            )}

            {/* GROUPED CMS WEBSITE SECTION */}
            {section === "cms" && (
              <div>
                <div className="mb-6 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
                  {[
                    { id: "tours", label: `Tours (${tours.length})`, icon: Mountain },
                    { id: "products", label: `Cửa hàng (${products.length})`, icon: ShoppingBag },
                    { id: "stories", label: `Nhật ký (${stories.length})`, icon: BookOpen },
                    { id: "feedbacks", label: `Feedback (${feedbacks.length})`, icon: MessageSquareQuote },
                    { id: "settings", label: "Trang chủ & Webhook", icon: Settings },
                    { id: "leads", label: `Log Lead Web (${leads.length})`, icon: Inbox },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setTab(item.id as AdminTab)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        tab === item.id
                          ? "bg-forest-dark text-white"
                          : "border border-stone-border bg-white text-bark hover:border-moss"
                      }`}
                    >
                      <item.icon className="h-4 w-4 text-ember" />
                      {item.label}
                    </button>
                  ))}
                </div>

        {/* TAB: TOURS */}
        {tab === "tours" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-stone-border bg-white p-4 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <input
                  value={tourSearch}
                  onChange={(e) => setTourSearch(e.target.value)}
                  placeholder="Tìm tour..."
                  className="flex-1 rounded-xl border border-stone-border bg-stone-bg/50 px-3 py-2 text-xs outline-none"
                />
                <button
                  onClick={addNewTour}
                  className="inline-flex items-center gap-1 rounded-xl bg-ember px-3 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm
                </button>
              </div>
              <div className="mt-3 max-h-[640px] space-y-1.5 overflow-y-auto pr-1">
                {filteredTours.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTourId(t.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left ${
                      t.id === activeTour?.id
                        ? "border-forest-dark bg-forest-dark text-white"
                        : "border-stone-border bg-stone-bg/40 text-bark hover:border-moss"
                    }`}
                  >
                    <img
                      src={t.coverImage}
                      alt={t.name}
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{t.name}</p>
                      <p className="font-mono text-xs opacity-75">
                        {formatVnd(t.priceVnd)} · {t.durationLabel}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {activeTour && (
              <div className="rounded-3xl border border-stone-border bg-white p-6 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border pb-4">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-forest-dark">
                      Sửa tour: {activeTour.name}
                    </h2>
                    <p className="font-mono text-xs text-sage">/tours/{activeTour.slug}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={deleteActiveTour}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                    <button
                      disabled={saving}
                      onClick={() =>
                        saveSection("tours", tours, "Đã lưu toàn bộ danh sách Tours!")
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white hover:bg-ember-dark disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Đang lưu..." : "Lưu thay đổi Tours"}
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Tên tour / Đỉnh</label>
                      <input
                        value={activeTour.name}
                        onChange={(e) => updateActiveTour({ name: e.target.value })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">URL Slug</label>
                      <input
                        value={activeTour.slug}
                        onChange={(e) => updateActiveTour({ slug: slugify(e.target.value) })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Giá bán (VNĐ)</label>
                      <input
                        type="number"
                        value={activeTour.priceVnd}
                        onChange={(e) => updateActiveTour({ priceVnd: Number(e.target.value) || 0 })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Giá gốc (nếu giảm)</label>
                      <input
                        type="number"
                        value={activeTour.originalPriceVnd ?? ""}
                        onChange={(e) =>
                          updateActiveTour({
                            originalPriceVnd: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Độ cao (m)</label>
                      <input
                        type="number"
                        value={activeTour.elevationM ?? ""}
                        onChange={(e) =>
                          updateActiveTour({
                            elevationM: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Quãng đường (km)</label>
                      <input
                        type="number"
                        value={activeTour.distanceKm ?? ""}
                        onChange={(e) =>
                          updateActiveTour({
                            distanceKm: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Thời lượng</label>
                      <input
                        value={activeTour.durationLabel}
                        onChange={(e) => updateActiveTour({ durationLabel: e.target.value })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Độ khó (1-10)</label>
                      <input
                        type="number"
                        step="0.5"
                        min={1}
                        max={10}
                        value={activeTour.difficultyScore}
                        onChange={(e) =>
                          updateActiveTour({ difficultyScore: Number(e.target.value) || 5 })
                        }
                        className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Nhóm độ khó</label>
                      <select
                        value={activeTour.difficultyLevel}
                        onChange={(e) =>
                          updateActiveTour({
                            difficultyLevel: e.target.value as Tour["difficultyLevel"],
                          })
                        }
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      >
                        <option value="nhe-nhang">Nhẹ nhàng</option>
                        <option value="vua-suc">Vừa sức</option>
                        <option value="thu-thach">Thử thách</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Khu vực / Tỉnh</label>
                      <input
                        value={activeTour.region}
                        onChange={(e) => updateActiveTour({ region: e.target.value })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Badges (cách nhau bằng dấu phẩy)
                      </label>
                      <input
                        value={activeTour.badges.join(", ")}
                        onChange={(e) =>
                          updateActiveTour({
                            badges: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <ImageUploaderField
                    label="Ảnh bìa Tour (tải ảnh mới hoặc dán URL)"
                    value={activeTour.coverImage || ""}
                    onChange={(url) => updateActiveTour({ coverImage: url })}
                  />

                  {/* Multi-photo Gallery Manager */}
                  <div className="rounded-2xl border border-stone-border bg-stone-bg/50 p-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-forest-dark">
                        Thư viện ảnh Tour ({activeTour.gallery?.length || 0} ảnh)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveTour({
                            gallery: [
                              ...(activeTour.gallery || []),
                              activeTour.coverImage || "",
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-moss px-3 py-1 text-[11px] font-semibold text-white hover:bg-forest-dark"
                      >
                        <Plus className="h-3 w-3" />
                        Thêm ô ảnh
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {(activeTour.gallery || []).map((imgUrl, gIdx) => (
                        <div
                          key={gIdx}
                          className="relative rounded-xl border border-stone-border bg-white p-3"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveTour({
                                gallery: (activeTour.gallery || []).filter((_, i) => i !== gIdx),
                              })
                            }
                            className="absolute right-2 top-2 rounded-lg p-1 text-red-500 hover:bg-red-50"
                            title="Xóa ảnh này"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <ImageUploaderField
                            label={`Ảnh #${gIdx + 1}`}
                            value={imgUrl}
                            onChange={(url) =>
                              updateActiveTour({
                                gallery: (activeTour.gallery || []).map((item, i) =>
                                  i === gIdx ? url : item
                                ),
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Mô tả chi tiết</label>
                    <textarea
                      rows={3}
                      value={activeTour.description || ""}
                      onChange={(e) => updateActiveTour({ description: e.target.value })}
                      className="w-full rounded-xl border border-stone-border p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Lời dặn từ Leader Về Rừng
                    </label>
                    <textarea
                      rows={2}
                      value={activeTour.leaderNote || ""}
                      onChange={(e) => updateActiveTour({ leaderNote: e.target.value })}
                      className="w-full rounded-xl border border-stone-border p-3 text-sm"
                    />
                  </div>

                  {/* Included & Excluded Costs Editor */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-emerald-800">
                        Chi phí đã bao gồm (mỗi dòng 1 mục)
                      </label>
                      <textarea
                        rows={5}
                        value={(activeTour.included || []).join("\n")}
                        onChange={(e) =>
                          updateActiveTour({
                            included: e.target.value.split("\n").filter((l) => l.trim()),
                          })
                        }
                        className="w-full rounded-xl border border-stone-border p-3 text-xs leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-sage">
                        Chi phí chưa bao gồm (mỗi dòng 1 mục)
                      </label>
                      <textarea
                        rows={5}
                        value={(activeTour.excluded || []).join("\n")}
                        onChange={(e) =>
                          updateActiveTour({
                            excluded: e.target.value.split("\n").filter((l) => l.trim()),
                          })
                        }
                        className="w-full rounded-xl border border-stone-border p-3 text-xs leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* FAQ Editor */}
                  <div className="rounded-2xl border border-stone-border bg-stone-bg/50 p-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-forest-dark">
                        Câu hỏi thường gặp — FAQ ({activeTour.faqs?.length || 0})
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveTour({
                            faqs: [
                              ...(activeTour.faqs || []),
                              { question: "Câu hỏi mới...", answer: "Câu trả lời..." },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-moss px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <Plus className="h-3 w-3" />
                        Thêm FAQ
                      </button>
                    </div>
                    <div className="mt-3 space-y-2.5">
                      {(activeTour.faqs || []).map((faq, fIdx) => (
                        <div
                          key={fIdx}
                          className="rounded-xl border border-stone-border bg-white p-3"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              value={faq.question}
                              onChange={(e) =>
                                updateActiveTour({
                                  faqs: (activeTour.faqs || []).map((item, i) =>
                                    i === fIdx ? { ...item, question: e.target.value } : item
                                  ),
                                })
                              }
                              className="flex-1 rounded-lg border border-stone-border px-2.5 py-1.5 text-xs font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveTour({
                                  faqs: (activeTour.faqs || []).filter((_, i) => i !== fIdx),
                                })
                              }
                              className="rounded-lg p-1 text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={faq.answer}
                            onChange={(e) =>
                              updateActiveTour({
                                faqs: (activeTour.faqs || []).map((item, i) =>
                                  i === fIdx ? { ...item, answer: e.target.value } : item
                                ),
                              })
                            }
                            className="mt-2 w-full rounded-lg border border-stone-border p-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={activeTour.listedOnHomepage}
                      onChange={(e) => updateActiveTour({ listedOnHomepage: e.target.checked })}
                    />
                    Hiển thị tour này trên Trang chủ
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: PRODUCTS */}
        {tab === "products" && (
          <div className="mt-6 rounded-3xl border border-stone-border bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border pb-4">
              <h2 className="font-serif text-xl font-bold text-forest-dark">
                Quản lý Cửa hàng đồ trekking ({products.length} SP)
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setProducts((prev) => [
                      {
                        id: `prod-${Date.now()}`,
                        sku: `VR-${Date.now().toString().slice(-4)}`,
                        name: "Sản phẩm mới",
                        category: "Phụ kiện cắm trại",
                        priceVnd: 250000,
                        originalPriceVnd: null,
                        stock: 10,
                        colors: ["Đen", "Xanh rêu"],
                        sizes: ["Free size"],
                        image:
                          "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80",
                        gallery: [],
                        description: "Mô tả sản phẩm...",
                      },
                      ...prev,
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-moss px-4 py-2 text-xs font-semibold text-forest-dark"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm SP
                </button>
                <button
                  disabled={saving}
                  onClick={() =>
                    saveSection("products", products, "Đã lưu danh sách Cửa hàng!")
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white"
                >
                  <Save className="h-3.5 w-3.5" />
                  Lưu Cửa hàng
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {products.map((prod, idx) => (
                <div
                  key={prod.id}
                  className="space-y-3 rounded-2xl border border-stone-border bg-stone-bg/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={prod.name}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                        )
                      }
                      className="flex-1 rounded-xl border border-stone-border bg-white px-3 py-1.5 text-xs font-bold"
                    />
                    <button
                      onClick={() => setProducts((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={prod.sku}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                        )
                      }
                      placeholder="Mã SP"
                      className="rounded-xl border border-stone-border bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      type="number"
                      value={prod.priceVnd}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, priceVnd: Number(e.target.value) || 0 } : x
                          )
                        )
                      }
                      placeholder="Giá"
                      className="rounded-xl border border-stone-border bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      type="number"
                      value={prod.stock}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, stock: Number(e.target.value) || 0 } : x
                          )
                        )
                      }
                      placeholder="Tồn kho"
                      className="rounded-xl border border-stone-border bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <ImageUploaderField
                    label="Ảnh sản phẩm"
                    value={prod.image}
                    onChange={(url) =>
                      setProducts((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, image: url, gallery: [url] } : x
                        )
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: SETTINGS & WEBHOOK */}
        {tab === "settings" && settings && (
          <div className="mt-6 rounded-3xl border border-stone-border bg-white p-6">
            <div className="flex items-center justify-between border-b border-stone-border pb-4">
              <h2 className="font-serif text-xl font-bold text-forest-dark">
                Cài đặt Thương hiệu, Ảnh Hero & Webhook
              </h2>
              <button
                disabled={saving}
                onClick={() => saveSection("settings", settings, "Đã lưu cài đặt trang web!")}
                className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Đang lưu..." : "Lưu cài đặt"}
              </button>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <h3 className="font-mono text-xs font-bold uppercase text-ember">
                  Thương hiệu & Trang chủ
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Tên thương hiệu</label>
                    <input
                      value={settings.brandName}
                      onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                      className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Tên tiếng Anh</label>
                    <input
                      value={settings.brandEnglish}
                      onChange={(e) => setSettings({ ...settings, brandEnglish: e.target.value })}
                      className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Slogan</label>
                  <textarea
                    rows={3}
                    value={settings.slogan}
                    onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                    className="w-full rounded-xl border border-stone-border p-3 text-sm"
                  />
                </div>
                <ImageUploaderField
                  label="Ảnh nền Hero Trang chủ"
                  value={settings.heroImage}
                  onChange={(url) => setSettings({ ...settings, heroImage: url })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Hotline hiển thị</label>
                    <input
                      value={settings.contact.phone}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          contact: { ...settings.contact, phone: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">SĐT Zalo (liền nhau)</label>
                    <input
                      value={settings.contact.zalo}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          contact: { ...settings.contact, zalo: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-mono text-xs font-bold uppercase text-ember">
                  Cấu hình Webhook nhận Lead tư vấn
                </h3>
                <div className="rounded-2xl border border-moss/25 bg-moss/5 p-4 text-xs text-forest-dark">
                  Mỗi khi khách điền form tư vấn trên trang tour, hệ thống sẽ tự động lưu vào tab
                  Lead và bắn JSON payload về Webhook URL (Make / n8n / Zapier / Discord / Google
                  Apps Script) hoặc nhóm Telegram bên dưới.
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Webhook URL</label>
                  <input
                    value={settings.webhook.url}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        webhook: { ...settings.webhook, url: e.target.value },
                      })
                    }
                    placeholder="https://hook.eu2.make.com/..."
                    className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Webhook Secret (header X-VeRung-Signature)
                  </label>
                  <input
                    value={settings.webhook.secret}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        webhook: { ...settings.webhook, secret: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Telegram Bot Token (tùy chọn)
                    </label>
                    <input
                      value={settings.webhook.telegramBotToken}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          webhook: { ...settings.webhook, telegramBotToken: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Telegram Chat ID (tùy chọn)
                    </label>
                    <input
                      value={settings.webhook.telegramChatId}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          webhook: { ...settings.webhook, telegramChatId: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-stone-border px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: STORIES */}
        {tab === "stories" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-stone-border bg-white p-4 lg:col-span-4">
              <button
                onClick={addNewStory}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-ember py-2.5 text-xs font-semibold text-white hover:bg-ember-dark"
              >
                <Plus className="h-4 w-4" />
                Thêm nhật ký chuyến đi mới
              </button>
              <div className="mt-3 space-y-2">
                {stories.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedStoryId(s.id)}
                    className={`w-full rounded-2xl border p-3 text-left ${
                      s.id === activeStory?.id
                        ? "border-forest-dark bg-forest-dark text-white"
                        : "border-stone-border bg-stone-bg/50"
                    }`}
                  >
                    <p className="line-clamp-1 text-xs font-bold">{s.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] opacity-75">
                      {s.tourName} · {s.tripDate}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {activeStory && (
              <div className="rounded-3xl border border-stone-border bg-white p-6 lg:col-span-8">
                <div className="flex items-center justify-between border-b border-stone-border pb-4">
                  <h2 className="font-serif text-xl font-bold text-forest-dark">
                    Sửa Nhật ký chuyến đi
                  </h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const next = stories.filter((s) => s.id !== activeStory.id);
                        setStories(next);
                        setSelectedStoryId(next[0]?.id || "");
                      }}
                      className="rounded-full border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600"
                    >
                      Xóa
                    </button>
                    <button
                      disabled={saving}
                      onClick={() =>
                        saveSection("stories", stories, "Đã lưu danh sách Nhật ký chuyến đi!")
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Lưu Nhật ký
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Tiêu đề bài viết</label>
                    <input
                      value={activeStory.title}
                      onChange={(e) => updateActiveStory({ title: e.target.value })}
                      className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Cung đường</label>
                      <select
                        value={activeStory.tourSlug}
                        onChange={(e) => {
                          const t = tours.find((x) => x.slug === e.target.value);
                          updateActiveStory({
                            tourSlug: e.target.value,
                            tourName: t?.name || activeStory.tourName,
                          });
                        }}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      >
                        {tours.map((t) => (
                          <option key={t.slug} value={t.slug}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Ngày đi</label>
                      <input
                        type="date"
                        value={activeStory.tripDate}
                        onChange={(e) => updateActiveStory({ tripDate: e.target.value })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Thời tiết thực tế</label>
                      <input
                        value={activeStory.weatherSummary}
                        onChange={(e) => updateActiveStory({ weatherSummary: e.target.value })}
                        className="w-full rounded-xl border border-stone-border px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <ImageUploaderField
                    label="Ảnh bìa Nhật ký"
                    value={activeStory.coverImage}
                    onChange={(url) => updateActiveStory({ coverImage: url })}
                  />
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Tóm tắt</label>
                    <textarea
                      rows={2}
                      value={activeStory.summary}
                      onChange={(e) => updateActiveStory({ summary: e.target.value })}
                      className="w-full rounded-xl border border-stone-border p-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Nội dung chi tiết</label>
                    <textarea
                      rows={5}
                      value={activeStory.content}
                      onChange={(e) => updateActiveStory({ content: e.target.value })}
                      className="w-full rounded-xl border border-stone-border p-3 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: FEEDBACKS */}
        {tab === "feedbacks" && (
          <div className="mt-6 rounded-3xl border border-stone-border bg-white p-6">
            <div className="flex items-center justify-between border-b border-stone-border pb-4">
              <h2 className="font-serif text-xl font-bold text-forest-dark">
                Quản lý Feedback khách hàng
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={addNewFeedback}
                  className="inline-flex items-center gap-1 rounded-full border border-moss px-4 py-2 text-xs font-semibold text-forest-dark"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm Feedback
                </button>
                <button
                  disabled={saving}
                  onClick={() =>
                    saveSection("feedbacks", feedbacks, "Đã lưu danh sách Feedback!")
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white"
                >
                  <Save className="h-3.5 w-3.5" />
                  Lưu Feedback
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {feedbacks.map((fb, idx) => (
                <div
                  key={fb.id}
                  className="rounded-2xl border border-stone-border bg-stone-bg/40 p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-4">
                    <input
                      value={fb.authorName}
                      onChange={(e) =>
                        setFeedbacks((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, authorName: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Tên khách"
                      className="rounded-xl border border-stone-border bg-white px-3 py-2 text-xs font-semibold"
                    />
                    <input
                      value={fb.tourName}
                      onChange={(e) =>
                        setFeedbacks((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, tourName: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Tên cung"
                      className="rounded-xl border border-stone-border bg-white px-3 py-2 text-xs"
                    />
                    <input
                      value={fb.tripDate}
                      onChange={(e) =>
                        setFeedbacks((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, tripDate: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Thời gian"
                      className="rounded-xl border border-stone-border bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <label className="text-xs">
                        <input
                          type="checkbox"
                          checked={fb.featured}
                          onChange={(e) =>
                            setFeedbacks((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, featured: e.target.checked } : x
                              )
                            )
                          }
                          className="mr-1"
                        />
                        Nổi bật
                      </label>
                      <button
                        onClick={() => setFeedbacks((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={fb.quote}
                    onChange={(e) =>
                      setFeedbacks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, quote: e.target.value } : x))
                      )
                    }
                    className="mt-3 w-full rounded-xl border border-stone-border bg-white p-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: LEADS */}
        {tab === "leads" && (
          <div className="mt-6 rounded-3xl border border-stone-border bg-white p-6">
            <div className="flex items-center justify-between border-b border-stone-border pb-4">
              <h2 className="font-serif text-xl font-bold text-forest-dark">
                Danh sách Khách đăng ký tư vấn ({leads.length})
              </h2>
              <button
                disabled={saving}
                onClick={() => saveSection("leads", leads, "Đã cập nhật trạng thái Lead!")}
                className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Lưu trạng thái
              </button>
            </div>

            {leads.length === 0 ? (
              <p className="py-12 text-center text-sm text-sage">
                Chưa có khách nào gửi form. Thử gửi 1 yêu cầu từ trang chi tiết tour để kiểm tra!
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-border text-sage">
                      <th className="py-2.5 pr-3">Thời gian</th>
                      <th className="px-3 py-2.5">Khách / SĐT</th>
                      <th className="px-3 py-2.5">Cung đường</th>
                      <th className="px-3 py-2.5">Ngày / Số khách</th>
                      <th className="px-3 py-2.5">Webhook</th>
                      <th className="px-3 py-2.5">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/60">
                    {leads.map((lead, idx) => (
                      <tr key={lead.id}>
                        <td className="py-3 pr-3 font-mono text-[11px] text-sage">
                          {new Date(lead.createdAt).toLocaleString("vi-VN")}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-forest-dark">
                            {lead.fullName || "Khách"}
                          </p>
                          <a
                            href={`https://zalo.me/${lead.phone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[#0068FF] hover:underline"
                          >
                            {lead.phone} (Zalo)
                          </a>
                        </td>
                        <td className="px-3 py-3 font-semibold">{lead.tourName}</td>
                        <td className="px-3 py-3 font-mono">
                          {lead.preferredDate || "Linh hoạt"} · {lead.guestCount} khách
                        </td>
                        <td className="px-3 py-3 text-[11px] text-sage">
                          {lead.webhookMessage || "—"}
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={lead.status}
                            onChange={(e) =>
                              setLeads((prev) =>
                                prev.map((x, i) =>
                                  i === idx
                                    ? { ...x, status: e.target.value as ConsultationLead["status"] }
                                    : x
                                )
                              )
                            }
                            className="rounded-lg border border-stone-border bg-stone-bg px-2 py-1 text-xs"
                          >
                            <option value="new">Mới</option>
                            <option value="contacted">Đã liên hệ</option>
                            <option value="booked">Đã chốt cọc</option>
                            <option value="cancelled">Hủy</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
