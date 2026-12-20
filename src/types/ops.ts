export type StaffRole = "super_admin" | "admin" | "accountant" | "sale" | "leader";
export type LeaderLevel = "main" | "sup" | "trainee";
export type CustomerTier = "newbie" | "explorer" | "summit" | "legend";
export type LeadSource = "web" | "zalo" | "facebook" | "ctv";
export type LeadStatus =
  | "new"
  | "contacted"
  | "considering"
  | "holding"
  | "converted"
  | "lost";
export type DepartureStatus = "open" | "in_progress" | "completed" | "cancelled";
export type DepartureRuntimePhase = "in_progress" | "upcoming" | "completed" | "cancelled";
export type SettlementStatus = "pending" | "submitted" | "settled";
export type BookingStatus = "hold" | "deposited" | "paid_full" | "rescheduled" | "cancelled";
export type CheckinStatus = "pending" | "boarded" | "late" | "no_show";
export type PaymentType = "deposit" | "balance" | "leader_cash" | "refund" | "credit_apply";
export type PaymentMethod = "bank_transfer" | "cash" | "credit";
export type VerificationStatus = "pending" | "verified" | "rejected";
export type ExpenseCategory =
  | "vehicle"
  | "porter"
  | "camp_food"
  | "permit_insurance"
  | "medal"
  | "other";
export type ExpenseStatus = "pending" | "approved" | "rejected";

export interface StaffUser {
  id: string;
  username: string;
  fullName: string;
  phone: string;
  email: string;
  gender: "male" | "female";
  birthday: string; // YYYY-MM-DD
  idCardNumber: string;
  address: string;
  role: StaffRole;
  leaderLevel?: LeaderLevel | null;
  specialtyTours?: string;
  monthlyKpiVnd: number;
  commissionRate: number; // e.g. 0.05 = 5%
  bankName: string;
  bankAccount: string;
  bankOwner: string;
  bankInfo: string; // display summary
  joinedAt: string; // YYYY-MM-DD
  passwordHash: string;
  isActive: boolean;
  notes: string;
  createdBy?: string;
  createdAt: string;
}

export type PublicStaffUser = Omit<StaffUser, "passwordHash">;

export interface CrmCustomer {
  id: string;
  phone: string;
  fullName: string;
  email: string;
  gender: "male" | "female";
  dob: string; // YYYY-MM-DD
  address: string;
  idCardNumber: string;
  defaultMedalName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  healthStatus: string;
  dietaryNote: string;
  creditBalanceVnd: number;
  tier: CustomerTier;
  assignedSaleId?: string | null;
  assignedSaleName?: string;
  notes: string;
  pastTrips: { tourSlug: string; tourName: string; date: string; endDate: string; status: string }[];
  totalSpentVnd: number;
  createdAt: string;
}

export interface LeadNote {
  id: string;
  leadId: string;
  staffId: string;
  staffName: string;
  content: string;
  createdAt: string;
}

export interface OpsLead {
  id: string;
  customerName: string;
  phone: string;
  tourSlug: string;
  tourName: string;
  preferredDate: string;
  guestCount: number;
  source: LeadSource;
  status: LeadStatus;
  lostReason: string;
  assignedSaleId?: string | null;
  assignedSaleName?: string;
  nextFollowupAt: string;
  createdAt: string;
  updatedAt: string;
  notes: LeadNote[];
}

export interface PickupPoint {
  id: string;
  name: string;
  defaultTime: string;
  address: string;
  isActive: boolean;
}

export interface DepartureLeaderAssignment {
  id: string;
  departureId: string;
  leaderId: string;
  leaderName: string;
  leaderPhone: string;
  tripRole: "main" | "sup";
  baseSalaryVnd: number;
  allowanceVnd: number;
  bonusTipVnd: number;
  cashAdvanceVnd: number;
  payrollStatus: "pending" | "approved" | "paid";
}

export interface TripExpense {
  id: string;
  departureId: string;
  category: ExpenseCategory;
  description: string;
  amountVnd: number;
  paidBy: "company" | "leader_cash";
  leaderId?: string | null;
  leaderName?: string;
  receiptImageUrl: string;
  status: ExpenseStatus;
  approvedByStaffId?: string | null;
  approvedByStaffName?: string;
  createdAt: string;
}

export interface Departure {
  id: string;
  tourSlug: string;
  tourName: string;
  tourShortName: string;
  coverImage: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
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
  runtimePhase: DepartureRuntimePhase;
  settlementStatus: SettlementStatus;
  leaders: DepartureLeaderAssignment[];
  expenses: TripExpense[];
  createdBy?: string | null;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  bookingId: string;
  bookingCode: string;
  customerName?: string;
  tourName?: string;
  type: PaymentType;
  method: PaymentMethod;
  amountVnd: number;
  proofImageUrl: string;
  collectedByStaffId?: string | null;
  collectedByStaffName?: string;
  verifiedByStaffId?: string | null;
  verifiedByStaffName?: string;
  status: VerificationStatus;
  note: string;
  createdAt: string;
}

export interface OpsBooking {
  id: string;
  bookingCode: string;
  groupCode: string;
  departureId: string;
  customerId: string;
  saleId: string;
  saleName: string;
  referrerStaffId?: string | null;
  referrerStaffName?: string;
  isReturningCustomer: boolean;
  status: BookingStatus;
  holdExpiresAt?: string | null;
  transportMode: "with_group" | "self_travel";
  pickupPointId: string;
  pickupPointName: string;
  medalName: string;
  dietaryNote: string;
  healthNote: string;
  unitPriceVnd: number;
  discountVnd: number;
  creditUsedVnd: number;
  fundContributionVnd: number;
  totalPayableVnd: number;
  depositVnd: number;
  paidVnd: number;
  remainingVnd: number;
  collectedByLeaderVnd: number;
  paymentStatus: "unpaid" | "deposited" | "paid_full";
  checkinStatus: CheckinStatus;
  checkedByLeaderId?: string | null;
  checkedByLeaderName?: string;
  checkedAt?: string | null;
  magicToken: string;
  waiverSignedAt?: string | null;
  waiverSignatureData?: string | null;
  note: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  beforeJson: string;
  afterJson: string;
  createdAt: string;
}
