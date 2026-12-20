import crypto from "crypto";
import type {
  AuditLog,
  BookingStatus,
  CheckinStatus,
  CrmCustomer,
  CustomerTier,
  Departure,
  DepartureLeaderAssignment,
  DepartureRuntimePhase,
  DepartureStatus,
  ExpenseCategory,
  ExpenseStatus,
  LeaderLevel,
  LeadNote,
  LeadSource,
  LeadStatus,
  OpsBooking,
  OpsLead,
  PaymentMethod,
  PaymentTransaction,
  PaymentType,
  PickupPoint,
  PublicStaffUser,
  SettlementStatus,
  StaffRole,
  StaffUser,
  TripExpense,
  VerificationStatus,
} from "@/types/ops";
import { getSqliteDb, runInTransaction, type SqliteDatabase } from "./sqlite";
import { hashPassword } from "./ops-auth";

let schemaInitialized = false;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
}

export function normalizePhone(raw: string): string {
  return String(raw || "").replace(/[^0-9+]/g, "").trim();
}

function computeTier(completedTrips: number): CustomerTier {
  if (completedTrips >= 10) return "legend";
  if (completedTrips >= 5) return "summit";
  if (completedTrips >= 2) return "explorer";
  return "newbie";
}

export function computeRuntimePhase(
  status: DepartureStatus,
  startDate: string,
  endDate: string
): DepartureRuntimePhase {
  if (status === "cancelled") return "cancelled";
  if (status === "completed") return "completed";
  const today = todayIso();
  if (endDate < today) return "completed";
  if (status === "in_progress" || (startDate <= today && today <= endDate)) {
    return "in_progress";
  }
  return "upcoming";
}

function initSchema(db: SqliteDatabase): void {
  if (schemaInitialized) return;

  db.exec(`
    CREATE TABLE IF NOT EXISTS staff_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'male',
      birthday TEXT NOT NULL DEFAULT '',
      id_card_number TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL,
      leader_level TEXT,
      specialty_tours TEXT NOT NULL DEFAULT '',
      monthly_kpi_vnd INTEGER NOT NULL DEFAULT 0,
      commission_rate REAL NOT NULL DEFAULT 0.04,
      bank_name TEXT NOT NULL DEFAULT '',
      bank_account TEXT NOT NULL DEFAULT '',
      bank_owner TEXT NOT NULL DEFAULT '',
      bank_info TEXT NOT NULL DEFAULT '',
      joined_at TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      created_by TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pickup_points (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      default_time TEXT NOT NULL DEFAULT '21:00',
      address TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      phone TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'female',
      dob TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      id_card_number TEXT NOT NULL DEFAULT '',
      default_medal_name TEXT NOT NULL DEFAULT '',
      emergency_contact_name TEXT NOT NULL DEFAULT '',
      emergency_contact_phone TEXT NOT NULL DEFAULT '',
      health_status TEXT NOT NULL DEFAULT 'Khỏe mạnh',
      dietary_note TEXT NOT NULL DEFAULT '',
      credit_balance_vnd INTEGER NOT NULL DEFAULT 0,
      tier TEXT NOT NULL DEFAULT 'newbie',
      assigned_sale_id TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (assigned_sale_id) REFERENCES staff_users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      tour_slug TEXT NOT NULL DEFAULT '',
      tour_name TEXT NOT NULL DEFAULT '',
      preferred_date TEXT NOT NULL DEFAULT '',
      guest_count INTEGER NOT NULL DEFAULT 1,
      source TEXT NOT NULL DEFAULT 'web',
      status TEXT NOT NULL DEFAULT 'new',
      lost_reason TEXT NOT NULL DEFAULT '',
      assigned_sale_id TEXT,
      next_followup_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (assigned_sale_id) REFERENCES staff_users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS lead_notes (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL,
      staff_id TEXT NOT NULL,
      staff_name TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
      FOREIGN KEY (staff_id) REFERENCES staff_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS departures (
      id TEXT PRIMARY KEY,
      tour_slug TEXT NOT NULL,
      tour_name TEXT NOT NULL,
      tour_short_name TEXT NOT NULL,
      cover_image TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      price_vnd INTEGER NOT NULL DEFAULT 0,
      min_guests INTEGER NOT NULL DEFAULT 6,
      max_guests INTEGER NOT NULL DEFAULT 15,
      vehicle_info TEXT NOT NULL DEFAULT '',
      driver_name TEXT NOT NULL DEFAULT '',
      driver_phone TEXT NOT NULL DEFAULT '',
      porter_leader_name TEXT NOT NULL DEFAULT '',
      porter_leader_phone TEXT NOT NULL DEFAULT '',
      porter_count INTEGER NOT NULL DEFAULT 0,
      camp_info TEXT NOT NULL DEFAULT '',
      zalo_group_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      settlement_status TEXT NOT NULL DEFAULT 'pending',
      created_by TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS departure_leaders (
      id TEXT PRIMARY KEY,
      departure_id TEXT NOT NULL,
      leader_id TEXT NOT NULL,
      trip_role TEXT NOT NULL DEFAULT 'main',
      base_salary_vnd INTEGER NOT NULL DEFAULT 1500000,
      allowance_vnd INTEGER NOT NULL DEFAULT 300000,
      bonus_tip_vnd INTEGER NOT NULL DEFAULT 0,
      cash_advance_vnd INTEGER NOT NULL DEFAULT 0,
      payroll_status TEXT NOT NULL DEFAULT 'pending',
      UNIQUE(departure_id, leader_id),
      FOREIGN KEY (departure_id) REFERENCES departures(id) ON DELETE CASCADE,
      FOREIGN KEY (leader_id) REFERENCES staff_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      booking_code TEXT NOT NULL UNIQUE,
      group_code TEXT NOT NULL DEFAULT '',
      departure_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      sale_id TEXT NOT NULL,
      referrer_staff_id TEXT,
      is_returning_customer INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'deposited',
      hold_expires_at TEXT,
      transport_mode TEXT NOT NULL DEFAULT 'with_group',
      pickup_point_id TEXT NOT NULL,
      pickup_point_name TEXT NOT NULL DEFAULT '',
      medal_name TEXT NOT NULL DEFAULT '',
      dietary_note TEXT NOT NULL DEFAULT '',
      health_note TEXT NOT NULL DEFAULT '',
      unit_price_vnd INTEGER NOT NULL DEFAULT 0,
      discount_vnd INTEGER NOT NULL DEFAULT 0,
      credit_used_vnd INTEGER NOT NULL DEFAULT 0,
      fund_contribution_vnd INTEGER NOT NULL DEFAULT 0,
      total_payable_vnd INTEGER NOT NULL DEFAULT 0,
      deposit_vnd INTEGER NOT NULL DEFAULT 0,
      paid_vnd INTEGER NOT NULL DEFAULT 0,
      remaining_vnd INTEGER NOT NULL DEFAULT 0,
      collected_by_leader_vnd INTEGER NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'deposited',
      checkin_status TEXT NOT NULL DEFAULT 'pending',
      checked_by_leader_id TEXT,
      checked_by_leader_name TEXT,
      checked_at TEXT,
      magic_token TEXT NOT NULL UNIQUE,
      waiver_signed_at TEXT,
      waiver_signature_data TEXT,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (departure_id) REFERENCES departures(id) ON DELETE RESTRICT,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
      FOREIGN KEY (sale_id) REFERENCES staff_users(id) ON DELETE RESTRICT,
      FOREIGN KEY (pickup_point_id) REFERENCES pickup_points(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      type TEXT NOT NULL,
      method TEXT NOT NULL DEFAULT 'bank_transfer',
      amount_vnd INTEGER NOT NULL,
      proof_image_url TEXT NOT NULL DEFAULT '',
      collected_by_staff_id TEXT,
      verified_by_staff_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trip_expenses (
      id TEXT PRIMARY KEY,
      departure_id TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount_vnd INTEGER NOT NULL,
      paid_by TEXT NOT NULL DEFAULT 'leader_cash',
      leader_id TEXT,
      receipt_image_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      approved_by_staff_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (departure_id) REFERENCES departures(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      before_json TEXT NOT NULL DEFAULT '',
      after_json TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_departure ON bookings(departure_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_sale ON bookings(sale_id);
    CREATE INDEX IF NOT EXISTS idx_departures_dates ON departures(start_date, end_date);
    CREATE INDEX IF NOT EXISTS idx_departures_tour ON departures(tour_slug);
    CREATE INDEX IF NOT EXISTS idx_leads_sale ON leads(assigned_sale_id);
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payment_transactions(booking_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_departure ON trip_expenses(departure_id);
  `);

  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM staff_users").get() as
    | { cnt: number }
    | undefined;
  if (!countRow || Number(countRow.cnt) === 0) {
    seedInitialData(db);
  }
  schemaInitialized = true;
}

function seedInitialData(db: SqliteDatabase): void {
  const now = new Date().toISOString();

  runInTransaction(db, () => {
    // 1. Staff Users (8 accounts across all 5 roles)
    const staffStmt = db.prepare(`
      INSERT INTO staff_users (
        id, username, password_hash, full_name, phone, email, gender, birthday,
        id_card_number, address, role, leader_level, specialty_tours,
        monthly_kpi_vnd, commission_rate, bank_name, bank_account, bank_owner,
        bank_info, joined_at, is_active, notes, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const staffSeed: unknown[][] = [
      [
        "u_super", "admin", hashPassword("verung2026"), "Nguyễn Hoàng Dũng",
        "0912000111", "dung@verung.vn", "male", "1992-05-15", "001092001234",
        "Cầu Giấy, Hà Nội", "super_admin", null, "", 0, 0,
        "Vietcombank", "001100999888", "NGUYEN HOANG DUNG", "VCB - 001100999888",
        "2023-01-10", 1, "Founder & Giám đốc điều hành Về Rừng", null, now,
      ],
      [
        "u_admin2", "admin2", hashPassword("123456"), "Trần Minh Anh",
        "0912000222", "minhanh@verung.vn", "female", "1995-08-20", "001195004567",
        "Đống Đa, Hà Nội", "admin", null, "", 0, 0,
        "Techcombank", "190366677788", "TRAN MINH ANH", "TCB - 190366677788",
        "2024-03-01", 1, "Trưởng phòng Điều hành Tour & Hậu cần", "u_super", now,
      ],
      [
        "u_ketoan1", "ketoan1", hashPassword("123456"), "Phạm Thị Lan",
        "0912000333", "ketoan@verung.vn", "female", "1994-11-02", "001194008899",
        "Thanh Xuân, Hà Nội", "accountant", null, "", 0, 0,
        "ACB", "2233445566", "PHAM THI LAN", "ACB - 2233445566",
        "2024-05-15", 1, "Kế toán tổng hợp & Quyết toán chuyến đi", "u_super", now,
      ],
      [
        "u_sale1", "sale1", hashPassword("123456"), "Lê Minh Ngọc",
        "0988111222", "ngoc.sale@verung.vn", "female", "1998-03-14", "001198002211",
        "Ba Đình, Hà Nội", "sale", null, "Tà Xùa, Kỳ Quan San, Lảo Thẩn",
        120000000, 0.05, "MB Bank", "9988776655", "LE MINH NGOC", "MB - 9988776655",
        "2024-06-01", 1, "Sale Senior phụ trách khách lẻ & nhóm công ty", "u_super", now,
      ],
      [
        "u_sale2", "sale2", hashPassword("123456"), "Vũ Thảo Vy",
        "0988333444", "vy.sale@verung.vn", "female", "2000-09-25", "001200007788",
        "Nam Từ Liêm, Hà Nội", "sale", null, "Lảo Thẩn, Ngũ Chỉ Sơn, Tà Chì Nhù",
        90000000, 0.04, "TPBank", "03344556677", "VU THAO VI", "TPB - 03344556677",
        "2025-01-15", 1, "Sale CSKH & khai thác khách quay lại", "u_admin2", now,
      ],
      [
        "u_leader1", "leader1", hashPassword("123456"), "Nguyễn Văn Khỏe",
        "0977555666", "khoe.leader@verung.vn", "male", "1997-12-20", "034097009911",
        "Hoàng Mai, Hà Nội", "leader", "main", "Kỳ Quan San, Ngũ Chỉ Sơn, Pu Ta Leng, Tà Xùa",
        0, 0.04, "Techcombank", "190388899900", "NGUYEN VAN KHOE", "TCB - 190388899900",
        "2023-08-01", 1, "Leader Main dày dặn kinh nghiệm cung khó, chứng chỉ sơ cấp cứu Wilderness", "u_super", now,
      ],
      [
        "u_leader2", "leader2", hashPassword("123456"), "Đặng Thị Hải Yến",
        "0977888999", "yen.leader@verung.vn", "female", "1999-07-08", "001199005544",
        "Hai Bà Trưng, Hà Nội", "leader", "sup", "Lảo Thẩn, Tà Xùa, Tà Chì Nhù, Hàm Lợn",
        0, 0.04, "VietinBank", "105889900112", "DANG THI HAI YEN", "VTB - 105889900112",
        "2024-09-10", 1, "Leader Sup nhiệt tình, chụp ảnh đẹp, chăm sóc khách mới cực tốt", "u_admin2", now,
      ],
      [
        "u_leader3", "leader3", hashPassword("123456"), "Lò Văn Páo",
        "0966222333", "pao.leader@verung.vn", "male", "1994-02-11", "010094001122",
        "Sa Pa, Lào Cai", "leader", "main", "Kỳ Quan San, Ngũ Chỉ Sơn, Nhìu Cồ San, Lảo Thẩn",
        0, 0.04, "Agribank", "8800205012345", "LO VAN PAO", "Agribank - 8800205012345",
        "2023-11-01", 1, "Leader bản địa Tây Bắc, rành thời tiết & kết nối đội Porter Lào Cai", "u_super", now,
      ],
    ];
    for (const row of staffSeed) staffStmt.run(...row);

    // 2. Pickup Points
    const ppStmt = db.prepare(
      "INSERT INTO pickup_points (id, name, default_time, address, is_active) VALUES (?, ?, ?, ?, 1)"
    );
    ppStmt.run("pp_bigc", "Big C Thăng Long", "20:30", "222 Trần Duy Hưng, Cầu Giấy, Hà Nội");
    ppStmt.run("pp_rapxiec", "Rạp Xiếc Trung Ương", "20:00", "67 Trần Nhân Tông, Hai Bà Trưng, Hà Nội");
    ppStmt.run("pp_hoabinh", "Công viên Hòa Bình", "21:00", "Phạm Văn Đồng, Bắc Từ Liêm, Hà Nội");
    ppStmt.run("pp_noibai", "Ngã tư Nội Bài", "21:30", "QL2A, Sóc Sơn, Hà Nội");

    // 3. Customers (8 realistic customers)
    const custStmt = db.prepare(`
      INSERT INTO customers (
        id, phone, full_name, email, gender, dob, address, id_card_number,
        default_medal_name, emergency_contact_name, emergency_contact_phone,
        health_status, dietary_note, credit_balance_vnd, tier, assigned_sale_id, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const customersSeed: unknown[][] = [
      [
        "c_01", "0904123456", "Nguyễn Thu Hà", "thuha@gmail.com", "female", "1996-12-19",
        "Đống Đa, Hà Nội", "001196012345", "NGUYEN THU HA", "Nguyễn Văn Hùng (Bố)", "0904999111",
        "Khỏe mạnh", "Ăn chay trường", 0, "explorer", "u_sale1", "Khách cực thích săn mây, hay đi cùng nhóm bạn", now,
      ],
      [
        "c_02", "0915678901", "Trần Quốc Bảo", "quocbao@gmail.com", "male", "1993-04-12",
        "Cầu Giấy, Hà Nội", "001093067890", "TRAN QUOC BAO", "Trần Thị Mai (Vợ)", "0915888222",
        "Tiền sử đau nhẹ đầu gối phải", "", 0, "summit", "u_sale1", "Khách VIP đã đi 4 cung, cần nhắc mang bó gối", now,
      ],
      [
        "c_03", "0936222333", "Lê Hoàng Nam", "hoangnam@gmail.com", "male", "1998-12-21",
        "Thanh Xuân, Hà Nội", "036098004455", "HOANG NAM", "Lê Thị Hương (Mẹ)", "0936777888",
        "Khỏe mạnh", "Dị ứng hải sản", 500000, "explorer", "u_sale1", "Còn 500k bảo lưu từ chuyến Hàm Lợn trước", now,
      ],
      [
        "c_04", "0982444555", "Phạm Ngọc Linh", "ngoclinh@gmail.com", "female", "2001-06-30",
        "Tây Hồ, Hà Nội", "001201009988", "LINH PHAM", "Phạm Văn Tuấn (Anh)", "0982111222",
        "Huyết áp thấp nhẹ", "", 0, "newbie", "u_sale2", "Lần đầu đi trek, cần Leader Sup đi kèm sát", now,
      ],
      [
        "c_05", "0973666777", "Đỗ Đức Anh", "ducanh@gmail.com", "male", "1995-09-10",
        "Long Biên, Hà Nội", "001095003322", "DUC ANH DO", "Đỗ Thị Lan (Chị)", "0973999000",
        "Khỏe mạnh, chạy marathon", "", 0, "explorer", "u_sale2", "Thể lực rất tốt", now,
      ],
      [
        "c_06", "0945888999", "Hoàng Mai Chi", "maichi@gmail.com", "female", "1999-01-18",
        "Hoàn Kiếm, Hà Nội", "001199007766", "MAI CHI", "Hoàng Văn Long (Bố)", "0945111333",
        "Khỏe mạnh", "", 0, "newbie", "u_sale1", "", now,
      ],
      [
        "c_07", "0918333444", "Bùi Quang Minh", "quangminh@gmail.com", "male", "1991-11-05",
        "Nam Từ Liêm, Hà Nội", "034091005566", "BUI QUANG MINH", "Bùi Thị Hoa (Vợ)", "0918222111",
        "Khỏe mạnh", "", 0, "explorer", "u_sale2", "Khách doanh nghiệp hay đặt nhóm", now,
      ],
      [
        "c_08", "0969555111", "Ngô Phương Thảo", "phuongthao@gmail.com", "female", "1997-08-22",
        "Hai Bà Trưng, Hà Nội", "001197006655", "PHUONG THAO", "Ngô Văn Bình (Bố)", "0969444333",
        "Khỏe mạnh", "Không ăn hành tỏi", 0, "newbie", "u_sale1", "", now,
      ],
    ];
    for (const row of customersSeed) custStmt.run(...row);

    // 4. Departures (5 departures spanning ALL phases: in_progress, upcoming, completed!)
    const depStmt = db.prepare(`
      INSERT INTO departures (
        id, tour_slug, tour_name, tour_short_name, cover_image,
        start_date, end_date, price_vnd, min_guests, max_guests,
        vehicle_info, driver_name, driver_phone, porter_leader_name, porter_leader_phone,
        porter_count, camp_info, zalo_group_url, status, settlement_status, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const depsSeed: unknown[][] = [
      // 1. IN PROGRESS (started yesterday, ends tomorrow)
      [
        "dep_laothan_live", "lao-than", "Lảo Thẩn — Nóc nhà Y Tý 2N1Đ", "Lảo Thẩn",
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80",
        addDaysIso(-1), addDaysIso(1), 2950000, 6, 15,
        "Giường nằm 24 phòng 29B-512.88", "Anh Thành", "0913444555",
        "A Sùng", "0388111222", 4, "Lán A Sùng độ cao 2.600m",
        "https://zalo.me/g/verung-laothan-live", "in_progress", "pending", "u_admin2", now,
      ],
      // 2. UPCOMING (+2 days)
      [
        "dep_kqs_next", "ky-quan-san", "Kỳ Quan San (Bạch Mộc Lương Tử) 3N2Đ", "Kỳ Quan San",
        "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&q=80",
        addDaysIso(2), addDaysIso(4), 3850000, 6, 14,
        "Limousine 16 chỗ 29F-088.66", "Anh Hùng", "0912777888",
        "A Páo Sàng Ma Sáo", "0399222333", 5, "Lán Núi Muối 2.100m",
        "https://zalo.me/g/verung-kqs-next", "open", "pending", "u_admin2", now,
      ],
      // 3. UPCOMING (+6 days, below min_guests to trigger Ops warning!)
      [
        "dep_ncs_next", "ngu-chi-son", "Ngũ Chỉ Sơn — Đệ nhất hùng sơn 2N1Đ", "Ngũ Chỉ Sơn",
        "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?w=800&q=80",
        addDaysIso(6), addDaysIso(8), 3450000, 6, 12,
        "Giường nằm Sa Pa Express 29B-609.12", "Anh Dũng", "0914555666",
        "Chú Tả Giàng Phình", "0377444555", 3, "Lán Ngũ Chỉ Sơn 2.300m",
        "https://zalo.me/g/verung-ncs-next", "open", "pending", "u_admin2", now,
      ],
      // 4. COMPLETED (submitted settlement waiting for Accountant)
      [
        "dep_tcn_done", "ta-chi-nhu", "Tà Chì Nhù — Thiên đường mây 2N1Đ", "Tà Chì Nhù",
        "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
        addDaysIso(-5), addDaysIso(-3), 3150000, 6, 15,
        "Xe 29 chỗ 29B-401.99", "Anh Lâm", "0916111999",
        "A Chư Mỏ Chì", "0366888999", 4, "Lán 2.400m Tà Chì Nhù",
        "https://zalo.me/g/verung-tcn-done", "completed", "submitted", "u_admin2", now,
      ],
      // 5. COMPLETED & SETTLED (full P&L history)
      [
        "dep_taxua_settled", "ta-xua", "Tà Xùa — Sống lưng khủng long 2N1Đ", "Tà Xùa",
        "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&q=80",
        addDaysIso(-12), addDaysIso(-10), 2850000, 6, 16,
        "Xe 16 chỗ Ford Transit 29B-305.44", "Anh Kiên", "0919333444",
        "A Lù Trạm Tấu", "0355666777", 4, "Lán Thảo Nguyên",
        "https://zalo.me/g/verung-taxua-settled", "completed", "settled", "u_super", now,
      ],
    ];
    for (const row of depsSeed) depStmt.run(...row);

    // 5. Departure Leaders
    const dlStmt = db.prepare(`
      INSERT INTO departure_leaders (
        id, departure_id, leader_id, trip_role, base_salary_vnd, allowance_vnd,
        bonus_tip_vnd, cash_advance_vnd, payroll_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    dlStmt.run("dl_1", "dep_laothan_live", "u_leader3", "main", 1800000, 300000, 0, 5000000, "pending");
    dlStmt.run("dl_2", "dep_laothan_live", "u_leader2", "sup", 1200000, 200000, 0, 0, "pending");
    dlStmt.run("dl_3", "dep_kqs_next", "u_leader1", "main", 2200000, 400000, 0, 6000000, "pending");
    dlStmt.run("dl_4", "dep_kqs_next", "u_leader2", "sup", 1400000, 300000, 0, 0, "pending");
    dlStmt.run("dl_5", "dep_ncs_next", "u_leader1", "main", 2000000, 300000, 0, 0, "pending");
    dlStmt.run("dl_6", "dep_tcn_done", "u_leader1", "main", 1800000, 300000, 300000, 4000000, "approved");
    dlStmt.run("dl_7", "dep_taxua_settled", "u_leader1", "main", 1800000, 300000, 500000, 4000000, "paid");
    dlStmt.run("dl_8", "dep_taxua_settled", "u_leader2", "sup", 1200000, 200000, 200000, 0, "paid");

    // 6. Bookings (12 realistic bookings across all departures)
    const bkStmt = db.prepare(`
      INSERT INTO bookings (
        id, booking_code, group_code, departure_id, customer_id, sale_id, referrer_staff_id,
        is_returning_customer, status, hold_expires_at, transport_mode, pickup_point_id,
        pickup_point_name, medal_name, dietary_note, health_note, unit_price_vnd, discount_vnd,
        credit_used_vnd, fund_contribution_vnd, total_payable_vnd, deposit_vnd, paid_vnd,
        remaining_vnd, collected_by_leader_vnd, payment_status, checkin_status,
        checked_by_leader_id, checked_by_leader_name, checked_at, magic_token,
        waiver_signed_at, waiver_signature_data, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const payStmt = db.prepare(`
      INSERT INTO payment_transactions (
        id, booking_id, type, method, amount_vnd, proof_image_url,
        collected_by_staff_id, verified_by_staff_id, status, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const bookingsSeed: {
      row: unknown[];
      txs: unknown[][];
    }[] = [
      // Live Lảo Thẩn (boarded)
      {
        row: [
          "bk_01", "VR-LT-101", "GRP-01", "dep_laothan_live", "c_01", "u_sale1", null,
          1, "paid_full", null, "with_group", "pp_bigc", "Big C Thăng Long",
          "NGUYEN THU HA", "Ăn chay trường", "Khỏe mạnh", 2950000, 100000, 0, 0,
          2850000, 1400000, 2850000, 0, 0, "paid_full", "boarded",
          "u_leader3", "Lò Văn Páo", now, "tok_lt_101", now, "Nguyen Thu Ha",
          "Khách cũ, nhắc nhà bếp suất ăn chay", now,
        ],
        txs: [
          ["tx_01", "bk_01", "deposit", "bank_transfer", 1400000, "", "u_sale1", "u_ketoan1", "verified", "Cọc đợt 1", now],
          ["tx_02", "bk_01", "balance", "bank_transfer", 1450000, "", "u_sale1", "u_ketoan1", "verified", "Thanh toán nốt", now],
        ],
      },
      {
        row: [
          "bk_02", "VR-LT-102", "GRP-01", "dep_laothan_live", "c_05", "u_sale2", null,
          1, "paid_full", null, "with_group", "pp_hoabinh", "Công viên Hòa Bình",
          "DUC ANH DO", "", "Khỏe mạnh", 2950000, 100000, 0, 0,
          2850000, 1400000, 2850000, 0, 1450000, "paid_full", "boarded",
          "u_leader3", "Lò Văn Páo", now, "tok_lt_102", now, "Do Duc Anh",
          "Đã đóng nốt tiền mặt cho Leader tại điểm đón", now,
        ],
        txs: [
          ["tx_03", "bk_02", "deposit", "bank_transfer", 1400000, "", "u_sale2", "u_ketoan1", "verified", "Cọc", now],
          ["tx_04", "bk_02", "leader_cash", "cash", 1450000, "", "u_leader3", null, "pending", "Leader thu hộ tại điểm đón", now],
        ],
      },
      // Upcoming Kỳ Quan San (mix of deposited, paid_full, hold, missing waiver!)
      {
        row: [
          "bk_03", "VR-KQS-201", "GRP-02", "dep_kqs_next", "c_01", "u_sale1", "u_leader1",
          1, "deposited", null, "with_group", "pp_bigc", "Big C Thăng Long",
          "NGUYEN THU HA", "Ăn chay trường", "Khỏe mạnh", 3850000, 150000, 0, 0,
          3700000, 1500000, 1500000, 2200000, 0, "deposited", "pending",
          null, null, null, "tok_kqs_201", now, "Nguyen Thu Ha",
          "Sinh nhật gần chuyến đi — chuẩn bị bánh", now,
        ],
        txs: [
          ["tx_05", "bk_03", "deposit", "bank_transfer", 1500000, "", "u_sale1", "u_ketoan1", "verified", "Cọc KQS", now],
        ],
      },
      {
        row: [
          "bk_04", "VR-KQS-202", "GRP-02", "dep_kqs_next", "c_02", "u_sale1", null,
          1, "paid_full", null, "with_group", "pp_bigc", "Big C Thăng Long",
          "TRAN QUOC BAO", "", "Đau nhẹ đầu gối phải", 3850000, 200000, 0, 0,
          3650000, 1500000, 3650000, 0, 0, "paid_full", "pending",
          null, null, null, "tok_kqs_202", now, "Tran Quoc Bao",
          "Khách VIP đi cùng nhóm Thu Hà", now,
        ],
        txs: [
          ["tx_06", "bk_04", "deposit", "bank_transfer", 3650000, "", "u_sale1", "u_ketoan1", "verified", "Chuyển full", now],
        ],
      },
      {
        row: [
          "bk_05", "VR-KQS-203", "", "dep_kqs_next", "c_03", "u_sale1", null,
          1, "deposited", null, "with_group", "pp_rapxiec", "Rạp Xiếc Trung Ương",
          "HOANG NAM", "Dị ứng hải sản", "Khỏe mạnh", 3850000, 100000, 0, 0,
          3750000, 1500000, 1500000, 2250000, 0, "deposited", "pending",
          null, null, null, "tok_kqs_203", null, null,
          "Chưa ký E-Waiver, cần Sale nhắc", now,
        ],
        txs: [
          ["tx_07", "bk_05", "deposit", "bank_transfer", 1500000, "", "u_sale1", null, "pending", "Chờ kế toán duyệt bill", now],
        ],
      },
      {
        row: [
          "bk_06", "VR-KQS-204", "", "dep_kqs_next", "c_04", "u_sale2", null,
          0, "hold", new Date(Date.now() + 18 * 3600 * 1000).toISOString(), "with_group",
          "pp_hoabinh", "Công viên Hòa Bình", "LINH PHAM", "", "Huyết áp thấp nhẹ",
          3850000, 0, 0, 0, 3850000, 0, 0, 3850000, 0, "unpaid", "pending",
          null, null, null, "tok_kqs_204", null, null,
          "Đang giữ chỗ 24h chờ chuyển cọc tối nay", now,
        ],
        txs: [],
      },
      // Upcoming Ngũ Chỉ Sơn (only 2 guests -> triggers under minGuests warning!)
      {
        row: [
          "bk_07", "VR-NCS-301", "", "dep_ncs_next", "c_06", "u_sale1", null,
          0, "deposited", null, "with_group", "pp_bigc", "Big C Thăng Long",
          "MAI CHI", "", "Khỏe mạnh", 3450000, 0, 0, 0,
          3450000, 1500000, 1500000, 1950000, 0, "deposited", "pending",
          null, null, null, "tok_ncs_301", null, null,
          "Khách mới đăng ký từ Website", now,
        ],
        txs: [
          ["tx_08", "bk_07", "deposit", "bank_transfer", 1500000, "", "u_sale1", "u_ketoan1", "verified", "Cọc NCS", now],
        ],
      },
      {
        row: [
          "bk_08", "VR-NCS-302", "", "dep_ncs_next", "c_07", "u_sale2", null,
          1, "paid_full", null, "self_travel", "pp_noibai", "Ngã tư Nội Bài",
          "BUI QUANG MINH", "", "Khỏe mạnh", 3450000, 100000, 0, 0,
          3350000, 3350000, 3350000, 0, 0, "paid_full", "pending",
          null, null, null, "tok_ncs_302", now, "Bui Quang Minh",
          "Tự đi xe riêng lên Sa Pa gặp đoàn", now,
        ],
        txs: [
          ["tx_09", "bk_08", "deposit", "bank_transfer", 3350000, "", "u_sale2", "u_ketoan1", "verified", "Đóng đủ", now],
        ],
      },
      // Completed Tà Chì Nhù (waiting settlement)
      {
        row: [
          "bk_09", "VR-TCN-401", "", "dep_tcn_done", "c_02", "u_sale1", null,
          1, "paid_full", null, "with_group", "pp_bigc", "Big C Thăng Long",
          "TRAN QUOC BAO", "", "Khỏe mạnh", 3150000, 150000, 0, 0,
          3000000, 1500000, 3000000, 0, 1500000, "paid_full", "boarded",
          "u_leader1", "Nguyễn Văn Khỏe", now, "tok_tcn_401", now, "Tran Quoc Bao",
          "Hoàn thành chạm đỉnh", now,
        ],
        txs: [
          ["tx_10", "bk_09", "deposit", "bank_transfer", 1500000, "", "u_sale1", "u_ketoan1", "verified", "Cọc", now],
          ["tx_11", "bk_09", "leader_cash", "cash", 1500000, "", "u_leader1", "u_ketoan1", "verified", "Thu hộ tiền mặt", now],
        ],
      },
      {
        row: [
          "bk_10", "VR-TCN-402", "", "dep_tcn_done", "c_08", "u_sale1", null,
          0, "paid_full", null, "with_group", "pp_rapxiec", "Rạp Xiếc Trung Ương",
          "PHUONG THAO", "Không ăn hành tỏi", "Khỏe mạnh", 3150000, 0, 0, 0,
          3150000, 1500000, 3150000, 0, 0, "paid_full", "boarded",
          "u_leader1", "Nguyễn Văn Khỏe", now, "tok_tcn_402", now, "Ngo Phuong Thao",
          "Hoàn thành chạm đỉnh", now,
        ],
        txs: [
          ["tx_12", "bk_10", "deposit", "bank_transfer", 3150000, "", "u_sale1", "u_ketoan1", "verified", "Đóng đủ", now],
        ],
      },
      // Completed & Settled Tà Xùa
      {
        row: [
          "bk_11", "VR-TX-501", "", "dep_taxua_settled", "c_01", "u_sale1", null,
          0, "paid_full", null, "with_group", "pp_bigc", "Big C Thăng Long",
          "NGUYEN THU HA", "Ăn chay trường", "Khỏe mạnh", 2850000, 0, 0, 0,
          2850000, 1400000, 2850000, 0, 0, "paid_full", "boarded",
          "u_leader1", "Nguyễn Văn Khỏe", now, "tok_tx_501", now, "Nguyen Thu Ha",
          "Chuyến đầu tiên, săn được biển mây cực đẹp", now,
        ],
        txs: [
          ["tx_13", "bk_11", "deposit", "bank_transfer", 2850000, "", "u_sale1", "u_ketoan1", "verified", "Đóng đủ", now],
        ],
      },
      {
        row: [
          "bk_12", "VR-TX-502", "", "dep_taxua_settled", "c_03", "u_sale2", null,
          0, "paid_full", null, "with_group", "pp_hoabinh", "Công viên Hòa Bình",
          "HOANG NAM", "Dị ứng hải sản", "Khỏe mạnh", 2850000, 0, 0, 0,
          2850000, 1400000, 2850000, 0, 0, "paid_full", "boarded",
          "u_leader1", "Nguyễn Văn Khỏe", now, "tok_tx_502", now, "Le Hoang Nam",
          "Hoàn thành tốt", now,
        ],
        txs: [
          ["tx_14", "bk_12", "deposit", "bank_transfer", 2850000, "", "u_sale2", "u_ketoan1", "verified", "Đóng đủ", now],
        ],
      },
    ];

    for (const b of bookingsSeed) {
      bkStmt.run(...b.row);
      for (const tx of b.txs) payStmt.run(...tx);
    }

    // 7. Trip Expenses (for P&L & Leader Settlement)
    const expStmt = db.prepare(`
      INSERT INTO trip_expenses (
        id, departure_id, category, description, amount_vnd, paid_by,
        leader_id, receipt_image_url, status, approved_by_staff_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    expStmt.run("exp_1", "dep_tcn_done", "porter", "Trả công 4 Porter Mỏ Chì (2 ngày)", 2400000, "leader_cash", "u_leader1", "", "pending", null, now);
    expStmt.run("exp_2", "dep_tcn_done", "camp_food", "Thực phẩm & lán nghỉ đêm 2.400m", 1650000, "leader_cash", "u_leader1", "", "pending", null, now);
    expStmt.run("exp_3", "dep_tcn_done", "vehicle", "Thuê xe 29 chỗ khứ hồi Hà Nội - Trạm Tấu", 4200000, "company", null, "", "approved", "u_ketoan1", now);
    expStmt.run("exp_4", "dep_taxua_settled", "vehicle", "Thuê xe 16 chỗ khứ hồi Tà Xùa", 3600000, "company", null, "", "approved", "u_ketoan1", now);
    expStmt.run("exp_5", "dep_taxua_settled", "porter", "Trả công đội Porter A Lù", 2200000, "leader_cash", "u_leader1", "", "approved", "u_ketoan1", now);
    expStmt.run("exp_6", "dep_taxua_settled", "camp_food", "Đồ ăn & lán nghỉ Thảo Nguyên", 1450000, "leader_cash", "u_leader1", "", "approved", "u_ketoan1", now);

    // 8. Leads Pipeline (5 leads across stages)
    const leadStmt = db.prepare(`
      INSERT INTO leads (
        id, customer_name, phone, tour_slug, tour_name, preferred_date,
        guest_count, source, status, lost_reason, assigned_sale_id,
        next_followup_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const lnStmt = db.prepare(`
      INSERT INTO lead_notes (id, lead_id, staff_id, staff_name, content, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    leadStmt.run("ld_01", "Trịnh Khánh Huyền", "0903111888", "lao-than", "Lảo Thẩn 2N1Đ", addDaysIso(10), 2, "web", "new", "", "u_sale1", todayIso(), now, now);
    leadStmt.run("ld_02", "Nguyễn Gia Bảo", "0917222999", "ky-quan-san", "Kỳ Quan San 3N2Đ", addDaysIso(2), 3, "zalo", "contacted", "", "u_sale1", todayIso(), now, now);
    lnStmt.run("ln_01", "ld_02", "u_sale1", "Lê Minh Ngọc", "Đã gửi lịch trình & bảng giá nhóm 3 người. Khách hẹn 19h tối nay chốt cọc.", now);
    leadStmt.run("ld_03", "Phan Thanh Tùng", "0984555777", "ngu-chi-son", "Ngũ Chỉ Sơn 2N1Đ", addDaysIso(6), 2, "facebook", "considering", "", "u_sale2", addDaysIso(1), now, now);
    lnStmt.run("ln_02", "ld_03", "u_sale2", "Vũ Thảo Vy", "Khách lo cung Ngũ Chỉ Sơn hơi khó, đã tư vấn thêm Lảo Thẩn làm phương án 2.", now);
    leadStmt.run("ld_04", "Phạm Ngọc Linh", "0982444555", "ky-quan-san", "Kỳ Quan San 3N2Đ", addDaysIso(2), 1, "web", "holding", "", "u_sale2", todayIso(), now, now);
    leadStmt.run("ld_05", "Đào Minh Quân", "0934999666", "ta-xua", "Tà Xùa 2N1Đ", addDaysIso(-2), 1, "web", "lost", "Khách bận lịch công tác đột xuất", "u_sale1", "", now, now);

    // 9. Audit Log
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, before_json, after_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "aud_init", "u_super", "Nguyễn Hoàng Dũng", "super_admin",
      "SYSTEM_INIT", "database", "ve-rung-ops.db",
      "Khởi tạo cơ sở dữ liệu SQLite chuẩn hóa 11 bảng (ACID + Foreign Keys)",
      "", "", now
    );
  });
}

function getDb(): SqliteDatabase {
  const db = getSqliteDb();
  initSchema(db);
  return db;
}

// ---------- Mappers ----------
function mapStaff(r: Record<string, unknown>): StaffUser {
  const bankName = String(r.bank_name || "");
  const bankAccount = String(r.bank_account || "");
  return {
    id: String(r.id),
    username: String(r.username),
    passwordHash: String(r.password_hash),
    fullName: String(r.full_name),
    phone: String(r.phone || ""),
    email: String(r.email || ""),
    gender: (r.gender === "female" ? "female" : "male"),
    birthday: String(r.birthday || ""),
    idCardNumber: String(r.id_card_number || ""),
    address: String(r.address || ""),
    role: r.role as StaffRole,
    leaderLevel: (r.leader_level as LeaderLevel) || null,
    specialtyTours: String(r.specialty_tours || ""),
    monthlyKpiVnd: Number(r.monthly_kpi_vnd || 0),
    commissionRate: Number(r.commission_rate || 0.04),
    bankName,
    bankAccount,
    bankOwner: String(r.bank_owner || ""),
    bankInfo: String(r.bank_info || (bankName && bankAccount ? `${bankName} - ${bankAccount}` : "")),
    joinedAt: String(r.joined_at || ""),
    isActive: Number(r.is_active) === 1,
    notes: String(r.notes || ""),
    createdBy: r.created_by ? String(r.created_by) : undefined,
    createdAt: String(r.created_at),
  };
}

export function toPublicUser(u: StaffUser): PublicStaffUser {
  const { passwordHash: _pw, ...pub } = u;
  void _pw;
  return pub;
}

// ---------- Audit Log ----------
export function writeAuditLog(input: {
  actor: { id: string; fullName: string; role: string };
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, before_json, after_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uid("aud"),
    input.actor.id,
    input.actor.fullName,
    input.actor.role,
    input.action,
    input.entityType,
    input.entityId,
    input.summary,
    input.before ? JSON.stringify(input.before).slice(0, 1500) : "",
    input.after ? JSON.stringify(input.after).slice(0, 1500) : "",
    new Date().toISOString()
  );
}

export function getAuditLogs(limit = 100): AuditLog[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
    .all(limit);
  return rows.map((r) => ({
    id: String(r.id),
    actorId: String(r.actor_id),
    actorName: String(r.actor_name),
    actorRole: String(r.actor_role),
    action: String(r.action),
    entityType: String(r.entity_type),
    entityId: String(r.entity_id),
    summary: String(r.summary || ""),
    beforeJson: String(r.before_json || ""),
    afterJson: String(r.after_json || ""),
    createdAt: String(r.created_at),
  }));
}

// ---------- Staff Users ----------
export function getUsers(): StaffUser[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM staff_users ORDER BY created_at ASC")
    .all()
    .map(mapStaff);
}

export function getPublicUsers(): PublicStaffUser[] {
  return getUsers().map(toPublicUser);
}

export function getUserByUsername(username: string): StaffUser | undefined {
  const db = getDb();
  const r = db
    .prepare("SELECT * FROM staff_users WHERE LOWER(username) = LOWER(?)")
    .get(username.trim());
  return r ? mapStaff(r) : undefined;
}

export function getUserById(id: string): StaffUser | undefined {
  const db = getDb();
  const r = db.prepare("SELECT * FROM staff_users WHERE id = ?").get(id);
  return r ? mapStaff(r) : undefined;
}

export function createStaffUser(
  input: {
    username: string;
    password: string;
    fullName: string;
    phone: string;
    email?: string;
    gender: "male" | "female";
    birthday?: string;
    idCardNumber?: string;
    address?: string;
    role: StaffRole;
    leaderLevel?: LeaderLevel | null;
    specialtyTours?: string;
    monthlyKpiVnd?: number;
    commissionRate?: number;
    bankName?: string;
    bankAccount?: string;
    bankOwner?: string;
    bankInfo?: string;
    notes?: string;
  },
  actor: PublicStaffUser
): PublicStaffUser {
  const db = getDb();
  const username = input.username.trim().toLowerCase();
  if (!username || username.length < 3) {
    throw new Error("Tên đăng nhập phải có ít nhất 3 ký tự.");
  }
  const exists = db
    .prepare("SELECT id FROM staff_users WHERE LOWER(username) = ?")
    .get(username);
  if (exists) throw new Error(`Tên đăng nhập "${username}" đã tồn tại.`);

  const id = uid("u");
  const now = new Date().toISOString();
  const bankInfo =
    input.bankInfo?.trim() ||
    (input.bankName && input.bankAccount ? `${input.bankName} - ${input.bankAccount}` : "");

  db.prepare(`
    INSERT INTO staff_users (
      id, username, password_hash, full_name, phone, email, gender, birthday,
      id_card_number, address, role, leader_level, specialty_tours,
      monthly_kpi_vnd, commission_rate, bank_name, bank_account, bank_owner,
      bank_info, joined_at, is_active, notes, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `).run(
    id,
    username,
    hashPassword(input.password),
    input.fullName.trim(),
    normalizePhone(input.phone),
    (input.email || "").trim(),
    input.gender,
    input.birthday || "1998-01-01",
    (input.idCardNumber || "").trim(),
    (input.address || "").trim(),
    input.role,
    input.role === "leader" ? input.leaderLevel || "sup" : null,
    (input.specialtyTours || "").trim(),
    Number(input.monthlyKpiVnd || (input.role === "sale" ? 100000000 : 0)),
    Number(input.commissionRate ?? (input.role === "sale" ? 0.04 : 0.04)),
    (input.bankName || "").trim(),
    (input.bankAccount || "").trim(),
    (input.bankOwner || "").trim(),
    bankInfo,
    todayIso(),
    (input.notes || "").trim(),
    actor.id,
    now
  );

  const created = toPublicUser(getUserById(id)!);
  writeAuditLog({
    actor,
    action: "CREATE_STAFF",
    entityType: "staff_user",
    entityId: id,
    summary: `Tạo tài khoản ${created.username} (${created.fullName} - ${created.role})`,
    after: { username: created.username, role: created.role },
  });
  return created;
}

export function updateStaffUser(
  id: string,
  patch: Partial<{
    fullName: string;
    phone: string;
    email: string;
    gender: "male" | "female";
    birthday: string;
    idCardNumber: string;
    address: string;
    leaderLevel: LeaderLevel | null;
    specialtyTours: string;
    monthlyKpiVnd: number;
    commissionRate: number;
    bankName: string;
    bankAccount: string;
    bankOwner: string;
    bankInfo: string;
    notes: string;
    password: string;
  }>,
  actor: PublicStaffUser
): PublicStaffUser {
  const db = getDb();
  const existing = getUserById(id);
  if (!existing) throw new Error("Không tìm thấy nhân sự.");

  const bankName = patch.bankName ?? existing.bankName;
  const bankAccount = patch.bankAccount ?? existing.bankAccount;
  const bankInfo =
    patch.bankInfo !== undefined
      ? patch.bankInfo
      : bankName && bankAccount
        ? `${bankName} - ${bankAccount}`
        : existing.bankInfo;

  db.prepare(`
    UPDATE staff_users SET
      full_name = ?, phone = ?, email = ?, gender = ?, birthday = ?,
      id_card_number = ?, address = ?, leader_level = ?, specialty_tours = ?,
      monthly_kpi_vnd = ?, commission_rate = ?, bank_name = ?, bank_account = ?,
      bank_owner = ?, bank_info = ?, notes = ?, password_hash = ?
    WHERE id = ?
  `).run(
    patch.fullName ?? existing.fullName,
    patch.phone !== undefined ? normalizePhone(patch.phone) : existing.phone,
    patch.email ?? existing.email,
    patch.gender ?? existing.gender,
    patch.birthday ?? existing.birthday,
    patch.idCardNumber ?? existing.idCardNumber,
    patch.address ?? existing.address,
    patch.leaderLevel !== undefined ? patch.leaderLevel : existing.leaderLevel ?? null,
    patch.specialtyTours ?? existing.specialtyTours ?? "",
    patch.monthlyKpiVnd ?? existing.monthlyKpiVnd,
    patch.commissionRate ?? existing.commissionRate,
    bankName,
    bankAccount,
    patch.bankOwner ?? existing.bankOwner,
    bankInfo,
    patch.notes ?? existing.notes,
    patch.password && patch.password.length >= 6
      ? hashPassword(patch.password)
      : existing.passwordHash,
    id
  );

  const updated = toPublicUser(getUserById(id)!);
  writeAuditLog({
    actor,
    action: "UPDATE_STAFF",
    entityType: "staff_user",
    entityId: id,
    summary: `Cập nhật hồ sơ nhân sự ${updated.fullName} (${updated.username})`,
  });
  return updated;
}

export function toggleUserActive(
  id: string,
  isActive: boolean,
  actor: PublicStaffUser
): PublicStaffUser {
  const db = getDb();
  const existing = getUserById(id);
  if (!existing) throw new Error("Không tìm thấy tài khoản.");
  db.prepare("UPDATE staff_users SET is_active = ? WHERE id = ?").run(isActive ? 1 : 0, id);
  const updated = toPublicUser(getUserById(id)!);
  writeAuditLog({
    actor,
    action: isActive ? "ENABLE_STAFF" : "DISABLE_STAFF",
    entityType: "staff_user",
    entityId: id,
    summary: `${isActive ? "Mở khóa" : "Khóa"} tài khoản ${updated.username}`,
  });
  return updated;
}

// ---------- Pickup Points ----------
export function getPickupPoints(): PickupPoint[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM pickup_points WHERE is_active = 1 ORDER BY default_time ASC")
    .all()
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      defaultTime: String(r.default_time || "20:30"),
      address: String(r.address || ""),
      isActive: Number(r.is_active) === 1,
    }));
}

// ---------- Departures & Expenses ----------
export function getDepartures(): Departure[] {
  const db = getDb();
  const depRows = db
    .prepare("SELECT * FROM departures ORDER BY start_date DESC")
    .all();

  const dlRows = db
    .prepare(`
      SELECT dl.*, u.full_name as leader_name, u.phone as leader_phone
      FROM departure_leaders dl
      JOIN staff_users u ON u.id = dl.leader_id
    `)
    .all();

  const expRows = db
    .prepare(`
      SELECT e.*, u.full_name as leader_name, a.full_name as approved_by_name
      FROM trip_expenses e
      LEFT JOIN staff_users u ON u.id = e.leader_id
      LEFT JOIN staff_users a ON a.id = e.approved_by_staff_id
      ORDER BY e.created_at DESC
    `)
    .all();

  const leadersByDep = new Map<string, DepartureLeaderAssignment[]>();
  for (const r of dlRows) {
    const depId = String(r.departure_id);
    const list = leadersByDep.get(depId) || [];
    list.push({
      id: String(r.id),
      departureId: depId,
      leaderId: String(r.leader_id),
      leaderName: String(r.leader_name || ""),
      leaderPhone: String(r.leader_phone || ""),
      tripRole: r.trip_role === "sup" ? "sup" : "main",
      baseSalaryVnd: Number(r.base_salary_vnd || 0),
      allowanceVnd: Number(r.allowance_vnd || 0),
      bonusTipVnd: Number(r.bonus_tip_vnd || 0),
      cashAdvanceVnd: Number(r.cash_advance_vnd || 0),
      payrollStatus: (r.payroll_status as "pending" | "approved" | "paid") || "pending",
    });
    leadersByDep.set(depId, list);
  }

  const expByDep = new Map<string, TripExpense[]>();
  for (const r of expRows) {
    const depId = String(r.departure_id);
    const list = expByDep.get(depId) || [];
    list.push({
      id: String(r.id),
      departureId: depId,
      category: r.category as ExpenseCategory,
      description: String(r.description || ""),
      amountVnd: Number(r.amount_vnd || 0),
      paidBy: r.paid_by === "company" ? "company" : "leader_cash",
      leaderId: r.leader_id ? String(r.leader_id) : null,
      leaderName: r.leader_name ? String(r.leader_name) : "",
      receiptImageUrl: String(r.receipt_image_url || ""),
      status: (r.status as ExpenseStatus) || "pending",
      approvedByStaffId: r.approved_by_staff_id ? String(r.approved_by_staff_id) : null,
      approvedByStaffName: r.approved_by_name ? String(r.approved_by_name) : "",
      createdAt: String(r.created_at),
    });
    expByDep.set(depId, list);
  }

  return depRows.map((r) => {
    const status = (r.status as DepartureStatus) || "open";
    const startDate = String(r.start_date);
    const endDate = String(r.end_date || startDate);
    return {
      id: String(r.id),
      tourSlug: String(r.tour_slug),
      tourName: String(r.tour_name),
      tourShortName: String(r.tour_short_name || r.tour_name),
      coverImage: String(r.cover_image || ""),
      startDate,
      endDate,
      priceVnd: Number(r.price_vnd || 0),
      minGuests: Number(r.min_guests || 6),
      maxGuests: Number(r.max_guests || 15),
      vehicleInfo: String(r.vehicle_info || ""),
      driverName: String(r.driver_name || ""),
      driverPhone: String(r.driver_phone || ""),
      porterLeaderName: String(r.porter_leader_name || ""),
      porterLeaderPhone: String(r.porter_leader_phone || ""),
      porterCount: Number(r.porter_count || 0),
      campInfo: String(r.camp_info || ""),
      zaloGroupUrl: String(r.zalo_group_url || ""),
      status,
      runtimePhase: computeRuntimePhase(status, startDate, endDate),
      settlementStatus: (r.settlement_status as SettlementStatus) || "pending",
      leaders: leadersByDep.get(String(r.id)) || [],
      expenses: expByDep.get(String(r.id)) || [],
      createdBy: r.created_by ? String(r.created_by) : null,
      createdAt: String(r.created_at),
    };
  });
}

export function getDepartureById(id: string): Departure | undefined {
  return getDepartures().find((d) => d.id === id);
}

function checkLeaderScheduleConflict(
  db: SqliteDatabase,
  leaderId: string,
  startDate: string,
  endDate: string,
  excludeDepartureId?: string
): string | null {
  const conflict = db
    .prepare(`
      SELECT d.tour_short_name, d.start_date, d.end_date
      FROM departure_leaders dl
      JOIN departures d ON d.id = dl.departure_id
      WHERE dl.leader_id = ?
        AND d.status != 'cancelled'
        AND d.id != ?
        AND d.start_date <= ?
        AND d.end_date >= ?
      LIMIT 1
    `)
    .get(leaderId, excludeDepartureId || "", endDate, startDate);

  if (conflict) {
    return `Leader bị trùng lịch với đoàn "${conflict.tour_short_name}" (${conflict.start_date} → ${conflict.end_date}).`;
  }
  return null;
}

export function createDeparture(
  input: {
    tourSlug: string;
    tourName: string;
    tourShortName: string;
    coverImage?: string;
    startDate: string;
    endDate?: string;
    priceVnd: number;
    minGuests?: number;
    maxGuests: number;
    vehicleInfo?: string;
    driverName?: string;
    driverPhone?: string;
    porterLeaderName?: string;
    porterLeaderPhone?: string;
    porterCount?: number;
    campInfo?: string;
    zaloGroupUrl?: string;
    leaders: {
      leaderId: string;
      tripRole: "main" | "sup";
      baseSalaryVnd: number;
      allowanceVnd?: number;
      cashAdvanceVnd?: number;
    }[];
  },
  actor: PublicStaffUser
): Departure {
  const db = getDb();
  const id = uid("dep");
  const now = new Date().toISOString();
  const startDate = input.startDate;
  const endDate =
    input.endDate && input.endDate >= startDate
      ? input.endDate
      : (() => {
          const d = new Date(startDate);
          d.setDate(d.getDate() + 2);
          return d.toISOString().slice(0, 10);
        })();

  runInTransaction(db, () => {
    for (const l of input.leaders) {
      const err = checkLeaderScheduleConflict(db, l.leaderId, startDate, endDate);
      if (err) throw new Error(err);
    }

    db.prepare(`
      INSERT INTO departures (
        id, tour_slug, tour_name, tour_short_name, cover_image,
        start_date, end_date, price_vnd, min_guests, max_guests,
        vehicle_info, driver_name, driver_phone, porter_leader_name,
        porter_leader_phone, porter_count, camp_info, zalo_group_url,
        status, settlement_status, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 'pending', ?, ?)
    `).run(
      id,
      input.tourSlug,
      input.tourName,
      input.tourShortName || input.tourName,
      input.coverImage || "",
      startDate,
      endDate,
      Number(input.priceVnd || 0),
      Number(input.minGuests || 6),
      Number(input.maxGuests || 15),
      input.vehicleInfo || "",
      input.driverName || "",
      input.driverPhone || "",
      input.porterLeaderName || "",
      input.porterLeaderPhone || "",
      Number(input.porterCount || 0),
      input.campInfo || "",
      input.zaloGroupUrl || "",
      actor.id,
      now
    );

    const dlStmt = db.prepare(`
      INSERT INTO departure_leaders (
        id, departure_id, leader_id, trip_role, base_salary_vnd,
        allowance_vnd, bonus_tip_vnd, cash_advance_vnd, payroll_status
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, 'pending')
    `);
    for (const l of input.leaders) {
      dlStmt.run(
        uid("dl"),
        id,
        l.leaderId,
        l.tripRole,
        Number(l.baseSalaryVnd || (l.tripRole === "main" ? 1800000 : 1200000)),
        Number(l.allowanceVnd || 300000),
        Number(l.cashAdvanceVnd || 0)
      );
    }
  });

  const created = getDepartureById(id)!;
  writeAuditLog({
    actor,
    action: "CREATE_DEPARTURE",
    entityType: "departure",
    entityId: id,
    summary: `Mở chuyến ${created.tourShortName} (${created.startDate} → ${created.endDate})`,
  });
  return created;
}

export function updateDeparture(
  id: string,
  patch: Partial<{
    startDate: string;
    endDate: string;
    priceVnd: number;
    minGuests: number;
    maxGuests: number;
    vehicleInfo: string;
    driverName: string;
    driverPhone: string;
    porterLeaderName: string;
    porterLeaderPhone: string;
    porterCount: number;
    campInfo: string;
    zaloGroupUrl: string;
    status: DepartureStatus;
    settlementStatus: SettlementStatus;
  }>,
  actor: PublicStaffUser
): Departure {
  const db = getDb();
  const existing = getDepartureById(id);
  if (!existing) throw new Error("Không tìm thấy chuyến đi.");

  db.prepare(`
    UPDATE departures SET
      start_date = ?, end_date = ?, price_vnd = ?, min_guests = ?, max_guests = ?,
      vehicle_info = ?, driver_name = ?, driver_phone = ?, porter_leader_name = ?,
      porter_leader_phone = ?, porter_count = ?, camp_info = ?, zalo_group_url = ?,
      status = ?, settlement_status = ?
    WHERE id = ?
  `).run(
    patch.startDate ?? existing.startDate,
    patch.endDate ?? existing.endDate,
    patch.priceVnd ?? existing.priceVnd,
    patch.minGuests ?? existing.minGuests,
    patch.maxGuests ?? existing.maxGuests,
    patch.vehicleInfo ?? existing.vehicleInfo,
    patch.driverName ?? existing.driverName,
    patch.driverPhone ?? existing.driverPhone,
    patch.porterLeaderName ?? existing.porterLeaderName,
    patch.porterLeaderPhone ?? existing.porterLeaderPhone,
    patch.porterCount ?? existing.porterCount,
    patch.campInfo ?? existing.campInfo,
    patch.zaloGroupUrl ?? existing.zaloGroupUrl,
    patch.status ?? existing.status,
    patch.settlementStatus ?? existing.settlementStatus,
    id
  );

  if (patch.settlementStatus === "settled") {
    db.prepare(
      "UPDATE departure_leaders SET payroll_status = 'paid' WHERE departure_id = ?"
    ).run(id);
  }

  const updated = getDepartureById(id)!;
  writeAuditLog({
    actor,
    action: "UPDATE_DEPARTURE",
    entityType: "departure",
    entityId: id,
    summary: `Cập nhật chuyến ${updated.tourShortName} (${updated.status} / ${updated.settlementStatus})`,
  });
  return updated;
}

// ---------- Customers (360° CRM) ----------
export function getCustomers(): CrmCustomer[] {
  const db = getDb();
  const custRows = db
    .prepare(`
      SELECT c.*, u.full_name as assigned_sale_name
      FROM customers c
      LEFT JOIN staff_users u ON u.id = c.assigned_sale_id
      ORDER BY c.created_at DESC
    `)
    .all();

  const bkRows = db
    .prepare(`
      SELECT b.customer_id, b.status as booking_status, b.paid_vnd,
             d.tour_slug, d.tour_name, d.start_date, d.end_date, d.status as dep_status
      FROM bookings b
      JOIN departures d ON d.id = b.departure_id
      WHERE b.status != 'cancelled'
      ORDER BY d.start_date DESC
    `)
    .all();

  const tripsByCust = new Map<
    string,
    { trips: CrmCustomer["pastTrips"]; spent: number; completed: number }
  >();
  for (const r of bkRows) {
    const cid = String(r.customer_id);
    const agg = tripsByCust.get(cid) || { trips: [], spent: 0, completed: 0 };
    const phase = computeRuntimePhase(
      r.dep_status as DepartureStatus,
      String(r.start_date),
      String(r.end_date)
    );
    agg.trips.push({
      tourSlug: String(r.tour_slug),
      tourName: String(r.tour_name),
      date: String(r.start_date),
      endDate: String(r.end_date),
      status: phase,
    });
    agg.spent += Number(r.paid_vnd || 0);
    if (phase === "completed") agg.completed += 1;
    tripsByCust.set(cid, agg);
  }

  return custRows.map((r) => {
    const cid = String(r.id);
    const agg = tripsByCust.get(cid) || { trips: [], spent: 0, completed: 0 };
    return {
      id: cid,
      phone: String(r.phone),
      fullName: String(r.full_name),
      email: String(r.email || ""),
      gender: r.gender === "male" ? "male" : "female",
      dob: String(r.dob || ""),
      address: String(r.address || ""),
      idCardNumber: String(r.id_card_number || ""),
      defaultMedalName: String(r.default_medal_name || ""),
      emergencyContactName: String(r.emergency_contact_name || ""),
      emergencyContactPhone: String(r.emergency_contact_phone || ""),
      healthStatus: String(r.health_status || "Khỏe mạnh"),
      dietaryNote: String(r.dietary_note || ""),
      creditBalanceVnd: Number(r.credit_balance_vnd || 0),
      tier: computeTier(agg.completed),
      assignedSaleId: r.assigned_sale_id ? String(r.assigned_sale_id) : null,
      assignedSaleName: r.assigned_sale_name ? String(r.assigned_sale_name) : "",
      notes: String(r.notes || ""),
      pastTrips: agg.trips,
      totalSpentVnd: agg.spent,
      createdAt: String(r.created_at),
    };
  });
}

// ---------- Bookings ----------
function mapBooking(r: Record<string, unknown>): OpsBooking {
  return {
    id: String(r.id),
    bookingCode: String(r.booking_code),
    groupCode: String(r.group_code || ""),
    departureId: String(r.departure_id),
    customerId: String(r.customer_id),
    saleId: String(r.sale_id),
    saleName: String(r.sale_name || ""),
    referrerStaffId: r.referrer_staff_id ? String(r.referrer_staff_id) : null,
    referrerStaffName: r.referrer_staff_name ? String(r.referrer_staff_name) : "",
    isReturningCustomer: Number(r.is_returning_customer) === 1,
    status: (r.status as BookingStatus) || "deposited",
    holdExpiresAt: r.hold_expires_at ? String(r.hold_expires_at) : null,
    transportMode: r.transport_mode === "self_travel" ? "self_travel" : "with_group",
    pickupPointId: String(r.pickup_point_id),
    pickupPointName: String(r.pickup_point_name || ""),
    medalName: String(r.medal_name || ""),
    dietaryNote: String(r.dietary_note || ""),
    healthNote: String(r.health_note || ""),
    unitPriceVnd: Number(r.unit_price_vnd || 0),
    discountVnd: Number(r.discount_vnd || 0),
    creditUsedVnd: Number(r.credit_used_vnd || 0),
    fundContributionVnd: Number(r.fund_contribution_vnd || 0),
    totalPayableVnd: Number(r.total_payable_vnd || 0),
    depositVnd: Number(r.deposit_vnd || 0),
    paidVnd: Number(r.paid_vnd || 0),
    remainingVnd: Number(r.remaining_vnd || 0),
    collectedByLeaderVnd: Number(r.collected_by_leader_vnd || 0),
    paymentStatus: (r.payment_status as "unpaid" | "deposited" | "paid_full") || "deposited",
    checkinStatus: (r.checkin_status as CheckinStatus) || "pending",
    checkedByLeaderId: r.checked_by_leader_id ? String(r.checked_by_leader_id) : null,
    checkedByLeaderName: r.checked_by_leader_name ? String(r.checked_by_leader_name) : undefined,
    checkedAt: r.checked_at ? String(r.checked_at) : null,
    magicToken: String(r.magic_token),
    waiverSignedAt: r.waiver_signed_at ? String(r.waiver_signed_at) : null,
    waiverSignatureData: r.waiver_signature_data ? String(r.waiver_signature_data) : null,
    note: String(r.note || ""),
    createdAt: String(r.created_at),
  };
}

export function getBookings(): OpsBooking[] {
  const db = getDb();
  return db
    .prepare(`
      SELECT b.*, s.full_name as sale_name, ref.full_name as referrer_staff_name
      FROM bookings b
      LEFT JOIN staff_users s ON s.id = b.sale_id
      LEFT JOIN staff_users ref ON ref.id = b.referrer_staff_id
      ORDER BY b.created_at DESC
    `)
    .all()
    .map(mapBooking);
}

export function getBookingByMagic(
  bookingCode: string,
  token: string
): { booking: OpsBooking; customer: CrmCustomer; departure: Departure; pickupPoints: PickupPoint[] } | null {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT b.*, s.full_name as sale_name, ref.full_name as referrer_staff_name
      FROM bookings b
      LEFT JOIN staff_users s ON s.id = b.sale_id
      LEFT JOIN staff_users ref ON ref.id = b.referrer_staff_id
      WHERE b.booking_code = ? AND b.magic_token = ?
    `)
    .get(bookingCode.trim(), token.trim());
  if (!row) return null;
  const booking = mapBooking(row);
  const customer = getCustomers().find((c) => c.id === booking.customerId);
  const departure = getDepartureById(booking.departureId);
  if (!customer || !departure) return null;
  return { booking, customer, departure, pickupPoints: getPickupPoints() };
}

export function createBooking(
  input: {
    departureId: string;
    groupCode?: string;
    fullName: string;
    phone: string;
    email?: string;
    gender: "male" | "female";
    dob?: string;
    address?: string;
    idCardNumber?: string;
    medalName?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    healthStatus?: string;
    dietaryNote?: string;
    transportMode: "with_group" | "self_travel";
    pickupPointId: string;
    unitPriceVnd?: number;
    discountVnd?: number;
    creditUsedVnd?: number;
    depositVnd: number;
    isHoldOnly?: boolean;
    proofImageUrl?: string;
    referrerStaffId?: string | null;
    note?: string;
  },
  actor: PublicStaffUser
): { booking: OpsBooking; customer: CrmCustomer; isReturning: boolean } {
  const db = getDb();
  const phone = normalizePhone(input.phone);
  if (!phone || !input.fullName.trim()) {
    throw new Error("Vui lòng nhập đầy đủ Họ tên và Số điện thoại khách hàng.");
  }

  let bookingId = "";
  let customerId = "";
  let isReturning = false;

  runInTransaction(db, () => {
    const dep = db
      .prepare("SELECT * FROM departures WHERE id = ?")
      .get(input.departureId);
    if (!dep) throw new Error("Không tìm thấy chuyến đi.");
    if (dep.status === "cancelled" || dep.status === "completed") {
      throw new Error("Chuyến đi này đã đóng hoặc đã hủy, không thể nhận thêm khách.");
    }

    // ACID seat availability check
    const occupiedRow = db
      .prepare(`
        SELECT COUNT(*) as cnt FROM bookings
        WHERE departure_id = ? AND status NOT IN ('cancelled', 'rescheduled')
      `)
      .get(input.departureId) as { cnt: number };
    const occupied = Number(occupiedRow?.cnt || 0);
    if (occupied >= Number(dep.max_guests)) {
      throw new Error(`Chuyến ${dep.tour_short_name} đã đủ ${dep.max_guests} chỗ!`);
    }

    const pp = db
      .prepare("SELECT * FROM pickup_points WHERE id = ?")
      .get(input.pickupPointId);
    const pickupPointId = pp ? String(pp.id) : "pp_bigc";
    const pickupPointName = pp ? String(pp.name) : "Big C Thăng Long";

    const now = new Date().toISOString();
    const existingCust = db
      .prepare("SELECT * FROM customers WHERE phone = ?")
      .get(phone);

    if (existingCust) {
      customerId = String(existingCust.id);
      const prevCount = db
        .prepare("SELECT COUNT(*) as cnt FROM bookings WHERE customer_id = ? AND status != 'cancelled'")
        .get(customerId) as { cnt: number };
      isReturning = Number(prevCount?.cnt || 0) > 0;

      db.prepare(`
        UPDATE customers SET
          full_name = ?, email = COALESCE(NULLIF(?, ''), email),
          gender = ?, dob = COALESCE(NULLIF(?, ''), dob),
          address = COALESCE(NULLIF(?, ''), address),
          id_card_number = COALESCE(NULLIF(?, ''), id_card_number),
          default_medal_name = COALESCE(NULLIF(?, ''), default_medal_name),
          emergency_contact_name = COALESCE(NULLIF(?, ''), emergency_contact_name),
          emergency_contact_phone = COALESCE(NULLIF(?, ''), emergency_contact_phone),
          health_status = COALESCE(NULLIF(?, ''), health_status),
          dietary_note = COALESCE(NULLIF(?, ''), dietary_note)
        WHERE id = ?
      `).run(
        input.fullName.trim(),
        input.email || "",
        input.gender,
        input.dob || "",
        input.address || "",
        input.idCardNumber || "",
        input.medalName || "",
        input.emergencyContactName || "",
        input.emergencyContactPhone || "",
        input.healthStatus || "",
        input.dietaryNote || "",
        customerId
      );
    } else {
      customerId = uid("c");
      db.prepare(`
        INSERT INTO customers (
          id, phone, full_name, email, gender, dob, address, id_card_number,
          default_medal_name, emergency_contact_name, emergency_contact_phone,
          health_status, dietary_note, credit_balance_vnd, tier, assigned_sale_id, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'newbie', ?, '', ?)
      `).run(
        customerId,
        phone,
        input.fullName.trim(),
        (input.email || "").trim(),
        input.gender,
        input.dob || "",
        (input.address || "Hà Nội").trim(),
        (input.idCardNumber || "").trim(),
        (input.medalName || input.fullName.toUpperCase()).trim(),
        (input.emergencyContactName || "").trim(),
        normalizePhone(input.emergencyContactPhone || ""),
        (input.healthStatus || "Khỏe mạnh").trim(),
        (input.dietaryNote || "").trim(),
        actor.id,
        now
      );
    }

    const custWallet = Number(
      (db.prepare("SELECT credit_balance_vnd FROM customers WHERE id = ?").get(customerId) as {
        credit_balance_vnd: number;
      })?.credit_balance_vnd || 0
    );
    const creditUsed = Math.min(Math.max(0, Number(input.creditUsedVnd || 0)), custWallet);
    if (creditUsed > 0) {
      db.prepare(
        "UPDATE customers SET credit_balance_vnd = credit_balance_vnd - ? WHERE id = ?"
      ).run(creditUsed, customerId);
    }

    const unitPrice = Number(input.unitPriceVnd || dep.price_vnd || 0);
    const discount = Math.max(0, Number(input.discountVnd || 0));
    const totalPayable = Math.max(0, unitPrice - discount - creditUsed);
    const deposit = input.isHoldOnly ? 0 : Math.max(0, Number(input.depositVnd || 0));
    const paidVnd = deposit;
    const remainingVnd = Math.max(0, totalPayable - paidVnd);

    let bookingStatus: BookingStatus = "deposited";
    let paymentStatus: "unpaid" | "deposited" | "paid_full" = "deposited";
    let holdExpiresAt: string | null = null;

    if (input.isHoldOnly || paidVnd === 0) {
      bookingStatus = "hold";
      paymentStatus = "unpaid";
      holdExpiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    } else if (remainingVnd === 0) {
      bookingStatus = "paid_full";
      paymentStatus = "paid_full";
    }

    bookingId = uid("bk");
    const codeSuffix = String(Math.floor(100 + Math.random() * 900));
    const bookingCode = `VR-${String(dep.start_date).slice(5).replace("-", "")}-${codeSuffix}`;
    const magicToken = crypto.randomBytes(12).toString("hex");

    db.prepare(`
      INSERT INTO bookings (
        id, booking_code, group_code, departure_id, customer_id, sale_id, referrer_staff_id,
        is_returning_customer, status, hold_expires_at, transport_mode, pickup_point_id,
        pickup_point_name, medal_name, dietary_note, health_note, unit_price_vnd, discount_vnd,
        credit_used_vnd, fund_contribution_vnd, total_payable_vnd, deposit_vnd, paid_vnd,
        remaining_vnd, collected_by_leader_vnd, payment_status, checkin_status, magic_token,
        note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0, ?, 'pending', ?, ?, ?)
    `).run(
      bookingId,
      bookingCode,
      (input.groupCode || "").trim(),
      input.departureId,
      customerId,
      actor.id,
      input.referrerStaffId || (actor.role === "leader" ? actor.id : null),
      isReturning ? 1 : 0,
      bookingStatus,
      holdExpiresAt,
      input.transportMode,
      pickupPointId,
      pickupPointName,
      (input.medalName || input.fullName.toUpperCase()).trim(),
      (input.dietaryNote || "").trim(),
      (input.healthStatus || "Khỏe mạnh").trim(),
      unitPrice,
      discount,
      creditUsed,
      totalPayable,
      deposit,
      paidVnd,
      remainingVnd,
      paymentStatus,
      magicToken,
      (input.note || "").trim(),
      now
    );

    if (deposit > 0) {
      db.prepare(`
        INSERT INTO payment_transactions (
          id, booking_id, type, method, amount_vnd, proof_image_url,
          collected_by_staff_id, verified_by_staff_id, status, note, created_at
        ) VALUES (?, ?, 'deposit', 'bank_transfer', ?, ?, ?, ?, ?, 'Cọc khi tạo đơn', ?)
      `).run(
        uid("tx"),
        bookingId,
        deposit,
        input.proofImageUrl || "",
        actor.id,
        actor.role === "super_admin" || actor.role === "accountant" ? actor.id : null,
        actor.role === "super_admin" || actor.role === "accountant" ? "verified" : "pending",
        now
      );
    }

    if (creditUsed > 0) {
      db.prepare(`
        INSERT INTO payment_transactions (
          id, booking_id, type, method, amount_vnd, proof_image_url,
          collected_by_staff_id, verified_by_staff_id, status, note, created_at
        ) VALUES (?, ?, 'credit_apply', 'credit', ?, '', ?, ?, 'verified', 'Áp dụng ví bảo lưu', ?)
      `).run(uid("tx"), bookingId, creditUsed, actor.id, actor.id, now);
    }
  });

  const booking = getBookings().find((b) => b.id === bookingId)!;
  const customer = getCustomers().find((c) => c.id === customerId)!;

  writeAuditLog({
    actor,
    action: "CREATE_BOOKING",
    entityType: "booking",
    entityId: booking.id,
    summary: `Tạo đơn ${booking.bookingCode} cho ${customer.fullName} (${booking.status}, đã cọc ${booking.paidVnd.toLocaleString("vi-VN")}đ)`,
  });

  return { booking, customer, isReturning };
}

export function updateBookingAction(
  bookingId: string,
  action: "edit" | "reschedule" | "cancel_credit" | "cancel_refund",
  payload: Record<string, unknown>,
  actor: PublicStaffUser
): OpsBooking {
  const db = getDb();
  const existing = getBookings().find((b) => b.id === bookingId);
  if (!existing) throw new Error("Không tìm thấy booking.");

  runInTransaction(db, () => {
    if (action === "edit") {
      const pickupPointId = String(payload.pickupPointId || existing.pickupPointId);
      const pp = db.prepare("SELECT name FROM pickup_points WHERE id = ?").get(pickupPointId);
      db.prepare(`
        UPDATE bookings SET
          pickup_point_id = ?, pickup_point_name = ?, transport_mode = ?,
          medal_name = ?, dietary_note = ?, health_note = ?, note = ?
        WHERE id = ?
      `).run(
        pickupPointId,
        pp ? String(pp.name) : existing.pickupPointName,
        payload.transportMode === "self_travel" ? "self_travel" : "with_group",
        String(payload.medalName ?? existing.medalName),
        String(payload.dietaryNote ?? existing.dietaryNote),
        String(payload.healthNote ?? existing.healthNote),
        String(payload.note ?? existing.note),
        bookingId
      );
    } else if (action === "reschedule") {
      const targetDepId = String(payload.targetDepartureId || "");
      const dep = db.prepare("SELECT * FROM departures WHERE id = ?").get(targetDepId);
      if (!dep) throw new Error("Không tìm thấy chuyến đi mới.");
      const occ = db
        .prepare("SELECT COUNT(*) as cnt FROM bookings WHERE departure_id = ? AND status NOT IN ('cancelled','rescheduled')")
        .get(targetDepId) as { cnt: number };
      if (Number(occ.cnt) >= Number(dep.max_guests)) {
        throw new Error("Chuyến đi mới đã hết chỗ.");
      }
      db.prepare("UPDATE bookings SET departure_id = ?, note = ? WHERE id = ?").run(
        targetDepId,
        `${existing.note ? existing.note + " | " : ""}Đổi lịch sang ${dep.tour_short_name} (${dep.start_date})`,
        bookingId
      );
    } else if (action === "cancel_credit" || action === "cancel_refund") {
      if (existing.status === "cancelled") throw new Error("Đơn đã hủy trước đó.");
      db.prepare("UPDATE bookings SET status = 'cancelled', remaining_vnd = 0 WHERE id = ?").run(
        bookingId
      );
      if (action === "cancel_credit" && existing.paidVnd > 0) {
        db.prepare(
          "UPDATE customers SET credit_balance_vnd = credit_balance_vnd + ? WHERE id = ?"
        ).run(existing.paidVnd, existing.customerId);
      } else if (action === "cancel_refund" && existing.paidVnd > 0) {
        db.prepare(`
          INSERT INTO payment_transactions (
            id, booking_id, type, method, amount_vnd, proof_image_url,
            collected_by_staff_id, status, note, created_at
          ) VALUES (?, ?, 'refund', 'bank_transfer', ?, '', ?, 'pending', 'Yêu cầu hoàn tiền do hủy tour', ?)
        `).run(uid("tx"), bookingId, existing.paidVnd, actor.id, new Date().toISOString());
      }
    }
  });

  const updated = getBookings().find((b) => b.id === bookingId)!;
  writeAuditLog({
    actor,
    action: `BOOKING_${action.toUpperCase()}`,
    entityType: "booking",
    entityId: bookingId,
    summary: `Cập nhật đơn ${updated.bookingCode} (${action})`,
  });
  return updated;
}

export function submitCustomerMagicForm(
  bookingCode: string,
  token: string,
  input: {
    fullName: string;
    dob: string;
    gender: "male" | "female";
    idCardNumber: string;
    address: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    healthStatus: string;
    dietaryNote: string;
    pickupPointId: string;
    transportMode: "with_group" | "self_travel";
    medalName: string;
    waiverSignatureData?: string;
  }
): OpsBooking {
  const db = getDb();
  const found = getBookingByMagic(bookingCode, token);
  if (!found) throw new Error("Đường dẫn hồ sơ không hợp lệ hoặc đã hết hạn.");

  const now = new Date().toISOString();
  runInTransaction(db, () => {
    const pp = db
      .prepare("SELECT name FROM pickup_points WHERE id = ?")
      .get(input.pickupPointId);
    db.prepare(`
      UPDATE customers SET
        full_name = ?, dob = ?, gender = ?, id_card_number = ?, address = ?,
        emergency_contact_name = ?, emergency_contact_phone = ?,
        health_status = ?, dietary_note = ?, default_medal_name = ?
      WHERE id = ?
    `).run(
      input.fullName.trim(),
      input.dob.trim(),
      input.gender,
      input.idCardNumber.trim(),
      input.address.trim(),
      input.emergencyContactName.trim(),
      normalizePhone(input.emergencyContactPhone),
      input.healthStatus.trim() || "Khỏe mạnh",
      input.dietaryNote.trim(),
      input.medalName.trim().toUpperCase(),
      found.customer.id
    );

    db.prepare(`
      UPDATE bookings SET
        pickup_point_id = ?, pickup_point_name = ?, transport_mode = ?,
        medal_name = ?, dietary_note = ?, health_note = ?,
        waiver_signed_at = COALESCE(?, waiver_signed_at),
        waiver_signature_data = COALESCE(?, waiver_signature_data)
      WHERE id = ?
    `).run(
      input.pickupPointId,
      pp ? String(pp.name) : found.booking.pickupPointName,
      input.transportMode,
      input.medalName.trim().toUpperCase(),
      input.dietaryNote.trim(),
      input.healthStatus.trim() || "Khỏe mạnh",
      input.waiverSignatureData ? now : null,
      input.waiverSignatureData || null,
      found.booking.id
    );
  });

  return getBookings().find((b) => b.id === found.booking.id)!;
}

// ---------- Check-in & Payments ----------
export function updateCheckin(
  input: {
    bookingId: string;
    checkinStatus: CheckinStatus;
    collectAmountVnd?: number;
    collectMethod?: PaymentMethod;
    proofImageUrl?: string;
  },
  actor: PublicStaffUser
): OpsBooking {
  const db = getDb();
  const existing = getBookings().find((b) => b.id === input.bookingId);
  if (!existing) throw new Error("Không tìm thấy booking.");

  const now = new Date().toISOString();
  runInTransaction(db, () => {
    let paidVnd = existing.paidVnd;
    let remainingVnd = existing.remainingVnd;
    let collectedByLeader = existing.collectedByLeaderVnd;
    let paymentStatus = existing.paymentStatus;
    let status = existing.status;

    const collect = Math.max(0, Number(input.collectAmountVnd || 0));
    if (collect > 0) {
      paidVnd += collect;
      remainingVnd = Math.max(0, existing.totalPayableVnd - paidVnd);
      if (input.collectMethod !== "bank_transfer") {
        collectedByLeader += collect;
      }
      paymentStatus = remainingVnd === 0 ? "paid_full" : "deposited";
      status = remainingVnd === 0 ? "paid_full" : "deposited";

      db.prepare(`
        INSERT INTO payment_transactions (
          id, booking_id, type, method, amount_vnd, proof_image_url,
          collected_by_staff_id, status, note, created_at
        ) VALUES (?, ?, 'leader_cash', ?, ?, ?, ?, 'pending', 'Leader thu hộ tại điểm đón', ?)
      `).run(
        uid("tx"),
        existing.id,
        input.collectMethod || "cash",
        collect,
        input.proofImageUrl || "",
        actor.id,
        now
      );
    }

    db.prepare(`
      UPDATE bookings SET
        checkin_status = ?, checked_by_leader_id = ?, checked_by_leader_name = ?,
        checked_at = ?, paid_vnd = ?, remaining_vnd = ?, collected_by_leader_vnd = ?,
        payment_status = ?, status = ?
      WHERE id = ?
    `).run(
      input.checkinStatus,
      actor.id,
      actor.fullName,
      now,
      paidVnd,
      remainingVnd,
      collectedByLeader,
      paymentStatus,
      status,
      existing.id
    );
  });

  const updated = getBookings().find((b) => b.id === existing.id)!;
  writeAuditLog({
    actor,
    action: "CHECKIN_UPDATE",
    entityType: "booking",
    entityId: existing.id,
    summary: `Điểm danh ${updated.bookingCode}: ${input.checkinStatus}${input.collectAmountVnd ? ` + thu hộ ${input.collectAmountVnd.toLocaleString("vi-VN")}đ` : ""}`,
  });
  return updated;
}

export function getPaymentTransactions(): PaymentTransaction[] {
  const db = getDb();
  return db
    .prepare(`
      SELECT p.*, b.booking_code, c.full_name as customer_name, d.tour_short_name as tour_name,
             u1.full_name as collected_by_name, u2.full_name as verified_by_name
      FROM payment_transactions p
      JOIN bookings b ON b.id = p.booking_id
      JOIN customers c ON c.id = b.customer_id
      JOIN departures d ON d.id = b.departure_id
      LEFT JOIN staff_users u1 ON u1.id = p.collected_by_staff_id
      LEFT JOIN staff_users u2 ON u2.id = p.verified_by_staff_id
      ORDER BY p.created_at DESC
    `)
    .all()
    .map((r) => ({
      id: String(r.id),
      bookingId: String(r.booking_id),
      bookingCode: String(r.booking_code),
      customerName: String(r.customer_name || ""),
      tourName: String(r.tour_name || ""),
      type: r.type as PaymentType,
      method: r.method as PaymentMethod,
      amountVnd: Number(r.amount_vnd || 0),
      proofImageUrl: String(r.proof_image_url || ""),
      collectedByStaffId: r.collected_by_staff_id ? String(r.collected_by_staff_id) : null,
      collectedByStaffName: r.collected_by_name ? String(r.collected_by_name) : "",
      verifiedByStaffId: r.verified_by_staff_id ? String(r.verified_by_staff_id) : null,
      verifiedByStaffName: r.verified_by_name ? String(r.verified_by_name) : "",
      status: (r.status as VerificationStatus) || "pending",
      note: String(r.note || ""),
      createdAt: String(r.created_at),
    }));
}

export function recordPaymentTransaction(
  input: {
    bookingId: string;
    type: PaymentType;
    method: PaymentMethod;
    amountVnd: number;
    proofImageUrl?: string;
    note?: string;
  },
  actor: PublicStaffUser
): PaymentTransaction {
  const db = getDb();
  const bk = getBookings().find((b) => b.id === input.bookingId);
  if (!bk) throw new Error("Không tìm thấy booking.");
  const amount = Math.max(0, Number(input.amountVnd || 0));
  if (amount <= 0) throw new Error("Số tiền phải lớn hơn 0.");

  const id = uid("tx");
  const now = new Date().toISOString();
  const autoVerify = actor.role === "super_admin" || actor.role === "accountant";

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO payment_transactions (
        id, booking_id, type, method, amount_vnd, proof_image_url,
        collected_by_staff_id, verified_by_staff_id, status, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      bk.id,
      input.type,
      input.method,
      amount,
      input.proofImageUrl || "",
      actor.id,
      autoVerify ? actor.id : null,
      autoVerify ? "verified" : "pending",
      input.note || "",
      now
    );

    if (input.type !== "refund") {
      const newPaid = bk.paidVnd + amount;
      const newRemaining = Math.max(0, bk.totalPayableVnd - newPaid);
      const newPayStatus = newRemaining === 0 ? "paid_full" : "deposited";
      const newStatus: BookingStatus = newRemaining === 0 ? "paid_full" : "deposited";
      db.prepare(`
        UPDATE bookings SET
          paid_vnd = ?, remaining_vnd = ?, payment_status = ?, status = ?, hold_expires_at = NULL
        WHERE id = ?
      `).run(newPaid, newRemaining, newPayStatus, newStatus, bk.id);
    }
  });

  writeAuditLog({
    actor,
    action: "RECORD_PAYMENT",
    entityType: "payment_transaction",
    entityId: id,
    summary: `Ghi nhận thanh toán ${amount.toLocaleString("vi-VN")}đ cho đơn ${bk.bookingCode}`,
  });

  return getPaymentTransactions().find((t) => t.id === id)!;
}

export function verifyPaymentTransaction(
  txId: string,
  decision: "verified" | "rejected",
  actor: PublicStaffUser
): PaymentTransaction {
  const db = getDb();
  const tx = getPaymentTransactions().find((t) => t.id === txId);
  if (!tx) throw new Error("Không tìm thấy giao dịch.");

  db.prepare(
    "UPDATE payment_transactions SET status = ?, verified_by_staff_id = ? WHERE id = ?"
  ).run(decision, actor.id, txId);

  writeAuditLog({
    actor,
    action: `PAYMENT_${decision.toUpperCase()}`,
    entityType: "payment_transaction",
    entityId: txId,
    summary: `${decision === "verified" ? "Duyệt" : "Từ chối"} giao dịch ${tx.amountVnd.toLocaleString("vi-VN")}đ (${tx.bookingCode})`,
  });

  return getPaymentTransactions().find((t) => t.id === txId)!;
}

// ---------- Trip Expenses ----------
export function createTripExpense(
  input: {
    departureId: string;
    category: ExpenseCategory;
    description: string;
    amountVnd: number;
    paidBy: "company" | "leader_cash";
    receiptImageUrl?: string;
  },
  actor: PublicStaffUser
): TripExpense {
  const db = getDb();
  const id = uid("exp");
  const now = new Date().toISOString();
  const autoApprove = actor.role === "super_admin" || actor.role === "accountant";

  db.prepare(`
    INSERT INTO trip_expenses (
      id, departure_id, category, description, amount_vnd, paid_by,
      leader_id, receipt_image_url, status, approved_by_staff_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.departureId,
    input.category,
    input.description.trim(),
    Math.max(0, Number(input.amountVnd || 0)),
    input.paidBy,
    input.paidBy === "leader_cash" ? actor.id : null,
    input.receiptImageUrl || "",
    autoApprove ? "approved" : "pending",
    autoApprove ? actor.id : null,
    now
  );

  writeAuditLog({
    actor,
    action: "CREATE_EXPENSE",
    entityType: "trip_expense",
    entityId: id,
    summary: `Thêm khoản chi ${Number(input.amountVnd).toLocaleString("vi-VN")}đ (${input.description})`,
  });

  const dep = getDepartureById(input.departureId)!;
  return dep.expenses.find((e) => e.id === id)!;
}

export function verifyTripExpense(
  expenseId: string,
  decision: "approved" | "rejected",
  actor: PublicStaffUser
): void {
  const db = getDb();
  db.prepare(
    "UPDATE trip_expenses SET status = ?, approved_by_staff_id = ? WHERE id = ?"
  ).run(decision, actor.id, expenseId);

  writeAuditLog({
    actor,
    action: `EXPENSE_${decision.toUpperCase()}`,
    entityType: "trip_expense",
    entityId: expenseId,
    summary: `${decision === "approved" ? "Duyệt" : "Từ chối"} khoản chi ${expenseId}`,
  });
}

// ---------- Leads Pipeline ----------
export function getLeads(): OpsLead[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT l.*, u.full_name as assigned_sale_name
      FROM leads l
      LEFT JOIN staff_users u ON u.id = l.assigned_sale_id
      ORDER BY l.updated_at DESC
    `)
    .all();

  const noteRows = db
    .prepare("SELECT * FROM lead_notes ORDER BY created_at DESC")
    .all();
  const notesByLead = new Map<string, LeadNote[]>();
  for (const r of noteRows) {
    const lid = String(r.lead_id);
    const list = notesByLead.get(lid) || [];
    list.push({
      id: String(r.id),
      leadId: lid,
      staffId: String(r.staff_id),
      staffName: String(r.staff_name),
      content: String(r.content),
      createdAt: String(r.created_at),
    });
    notesByLead.set(lid, list);
  }

  return rows.map((r) => ({
    id: String(r.id),
    customerName: String(r.customer_name),
    phone: String(r.phone),
    tourSlug: String(r.tour_slug || ""),
    tourName: String(r.tour_name || ""),
    preferredDate: String(r.preferred_date || ""),
    guestCount: Number(r.guest_count || 1),
    source: (r.source as LeadSource) || "web",
    status: (r.status as LeadStatus) || "new",
    lostReason: String(r.lost_reason || ""),
    assignedSaleId: r.assigned_sale_id ? String(r.assigned_sale_id) : null,
    assignedSaleName: r.assigned_sale_name ? String(r.assigned_sale_name) : "",
    nextFollowupAt: String(r.next_followup_at || ""),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    notes: notesByLead.get(String(r.id)) || [],
  }));
}

export function createOpsLead(input: {
  customerName: string;
  phone: string;
  tourSlug?: string;
  tourName?: string;
  preferredDate?: string;
  guestCount?: number;
  source?: LeadSource;
  assignedSaleId?: string | null;
  note?: string;
  actor?: PublicStaffUser;
}): OpsLead {
  const db = getDb();
  const id = uid("ld");
  const now = new Date().toISOString();

  // Auto round-robin assign to an active Sale if not provided
  let assignedSaleId = input.assignedSaleId || null;
  if (!assignedSaleId) {
    const sale = db
      .prepare(`
        SELECT u.id FROM staff_users u
        LEFT JOIN leads l ON l.assigned_sale_id = u.id
        WHERE u.role = 'sale' AND u.is_active = 1
        GROUP BY u.id
        ORDER BY COUNT(l.id) ASC
        LIMIT 1
      `)
      .get();
    if (sale) assignedSaleId = String(sale.id);
  }

  db.prepare(`
    INSERT INTO leads (
      id, customer_name, phone, tour_slug, tour_name, preferred_date,
      guest_count, source, status, lost_reason, assigned_sale_id,
      next_followup_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?, ?, ?)
  `).run(
    id,
    input.customerName.trim(),
    normalizePhone(input.phone),
    input.tourSlug || "",
    input.tourName || "",
    input.preferredDate || "",
    Number(input.guestCount || 1),
    input.source || "web",
    assignedSaleId,
    todayIso(),
    now,
    now
  );

  if (input.note && input.actor) {
    db.prepare(
      "INSERT INTO lead_notes (id, lead_id, staff_id, staff_name, content, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(uid("ln"), id, input.actor.id, input.actor.fullName, input.note.trim(), now);
  }

  return getLeads().find((l) => l.id === id)!;
}

export function updateOpsLead(
  leadId: string,
  patch: Partial<{
    status: LeadStatus;
    lostReason: string;
    assignedSaleId: string;
    nextFollowupAt: string;
    noteContent: string;
  }>,
  actor: PublicStaffUser
): OpsLead {
  const db = getDb();
  const existing = getLeads().find((l) => l.id === leadId);
  if (!existing) throw new Error("Không tìm thấy Lead.");
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE leads SET
      status = ?, lost_reason = ?, assigned_sale_id = ?, next_followup_at = ?, updated_at = ?
    WHERE id = ?
  `).run(
    patch.status ?? existing.status,
    patch.lostReason ?? existing.lostReason,
    patch.assignedSaleId ?? existing.assignedSaleId ?? null,
    patch.nextFollowupAt ?? existing.nextFollowupAt,
    now,
    leadId
  );

  if (patch.noteContent && patch.noteContent.trim()) {
    db.prepare(
      "INSERT INTO lead_notes (id, lead_id, staff_id, staff_name, content, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(uid("ln"), leadId, actor.id, actor.fullName, patch.noteContent.trim(), now);
  }

  return getLeads().find((l) => l.id === leadId)!;
}
