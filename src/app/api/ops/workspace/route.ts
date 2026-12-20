import { NextResponse } from "next/server";
import { getCreatableRoles, getCurrentOpsUser } from "@/lib/ops-auth";
import {
  getAuditLogs,
  getBookings,
  getCustomers,
  getDepartures,
  getLeads,
  getPaymentTransactions,
  getPickupPoints,
  getPublicUsers,
} from "@/lib/ops-store";
import { getTours } from "@/lib/data-store";

export async function GET() {
  const user = await getCurrentOpsUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const allUsers = getPublicUsers();
  const allDepartures = getDepartures();
  const allBookings = getBookings();
  const allCustomers = getCustomers();
  const allLeads = getLeads();
  const allPayments = getPaymentTransactions();
  const pickupPoints = getPickupPoints();
  const tours = (await getTours()).map((t) => ({
    slug: t.slug,
    name: t.name,
    shortName: t.name.split("—")[0].trim(),
    priceVnd: t.priceVnd,
    maxGuests: t.maxGuests,
    coverImage: t.coverImage,
  }));

  const vietQrConfig = {
    bankId: process.env.VIETQR_BANK_ID || "MB",
    accountNo: process.env.VIETQR_ACCOUNT_NO || "0912000111",
    accountName: process.env.VIETQR_ACCOUNT_NAME || "CONG TY TNHH VE RUNG",
  };

  // Full visibility for super_admin, admin, accountant
  if (user.role === "super_admin" || user.role === "admin" || user.role === "accountant") {
    return NextResponse.json({
      user,
      creatableRoles: getCreatableRoles(user.role),
      users: allUsers,
      pickupPoints,
      customers: allCustomers,
      departures: allDepartures,
      bookings: allBookings,
      leads: allLeads,
      payments: allPayments,
      auditLogs: getAuditLogs(120),
      tours,
      vietQrConfig,
    });
  }

  // Sale visibility: scoped to own bookings, own leads, own customers (plus customer lookup for existing phone)
  if (user.role === "sale") {
    const myBookings = allBookings.filter((b) => b.saleId === user.id);
    const myCustomerIds = new Set(myBookings.map((b) => b.customerId));
    const myCustomers = allCustomers.filter(
      (c) => c.assignedSaleId === user.id || myCustomerIds.has(c.id)
    );
    const myLeads = allLeads.filter((l) => !l.assignedSaleId || l.assignedSaleId === user.id);
    const myBookingIds = new Set(myBookings.map((b) => b.id));
    const myPayments = allPayments.filter((p) => myBookingIds.has(p.bookingId));

    // Occupancy map per departure (without exposing other sales' customer details)
    const occupiedByDep: Record<string, number> = {};
    for (const b of allBookings) {
      if (b.status !== "cancelled" && b.status !== "rescheduled") {
        occupiedByDep[b.departureId] = (occupiedByDep[b.departureId] || 0) + 1;
      }
    }

    return NextResponse.json({
      user,
      creatableRoles: [],
      pickupPoints,
      customers: myCustomers,
      departures: allDepartures,
      occupiedByDep,
      bookings: myBookings,
      leads: myLeads,
      payments: myPayments,
      tours,
      vietQrConfig,
    });
  }

  // Leader visibility: assigned departures + bookings in those departures + own referrals
  const myDepIds = new Set(
    allDepartures
      .filter((d) => d.leaders.some((l) => l.leaderId === user.id))
      .map((d) => d.id)
  );
  const myDepartures = allDepartures.filter((d) => myDepIds.has(d.id));
  const myBookings = allBookings.filter(
    (b) => myDepIds.has(b.departureId) || b.referrerStaffId === user.id
  );
  const visibleCustomerIds = new Set(myBookings.map((b) => b.customerId));
  const visibleCustomers = allCustomers.filter((c) => visibleCustomerIds.has(c.id));

  return NextResponse.json({
    user,
    creatableRoles: [],
    pickupPoints,
    customers: visibleCustomers,
    departures: myDepartures,
    allOpenDepartures: allDepartures.filter((d) => d.runtimePhase === "upcoming"),
    bookings: myBookings,
    tours,
    vietQrConfig,
  });
}
