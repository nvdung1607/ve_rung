import { NextRequest, NextResponse } from "next/server";
import { getLeads, getSiteSettings, getTours, saveLeads } from "@/lib/data-store";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { isValidVietnamesePhone, normalizeVietnamesePhone } from "@/lib/utils";
import { createOpsLead } from "@/lib/ops-store";
import type { ConsultationLead } from "@/types";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const leads = await getLeads();
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = normalizeVietnamesePhone(String(body.phone || ""));
    if (!isValidVietnamesePhone(phone)) {
      return NextResponse.json(
        { error: "Số điện thoại chưa hợp lệ (vui lòng nhập số Việt Nam 10 số)." },
        { status: 400 }
      );
    }

    const tours = await getTours();
    const matchedTour = tours.find((t) => t.slug === body.tourSlug);
    const guestCount = Math.max(1, Math.min(30, Number(body.guestCount) || 1));
    const tourName = matchedTour?.name || String(body.tourName || "Tư vấn chung");
    const estimatedRevenueVnd = matchedTour ? matchedTour.priceVnd * guestCount : 0;

    const lead: ConsultationLead = {
      id: `lead_${Date.now()}`,
      tourSlug: matchedTour?.slug || String(body.tourSlug || ""),
      tourName,
      fullName: String(body.fullName || "").trim(),
      phone,
      preferredDate: String(body.preferredDate || "").trim(),
      guestCount,
      note: String(body.note || "").trim(),
      estimatedRevenueVnd,
      status: "new",
      webhookDelivered: false,
      createdAt: new Date().toISOString(),
    };

    const settings = await getSiteSettings();
    const webhookUrl = settings.webhook?.url?.trim() || process.env.LEAD_WEBHOOK_URL?.trim() || "";
    const webhookSecret =
      settings.webhook?.secret?.trim() || process.env.LEAD_WEBHOOK_SECRET?.trim() || "";
    const tgToken =
      settings.webhook?.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
    const tgChatId =
      settings.webhook?.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID?.trim() || "";

    const outboundPayload = {
      event: "lead.created",
      brand: `${settings.brandName} / ${settings.brandEnglish}`,
      leadId: lead.id,
      createdAt: lead.createdAt,
      customer: {
        fullName: lead.fullName || "Khách chưa để lại tên",
        phone: lead.phone,
        zaloQuickLink: `https://zalo.me/${lead.phone.replace(/^\+84/, "0")}`,
      },
      bookingIntent: {
        tourSlug: lead.tourSlug,
        tourName: lead.tourName,
        preferredDate: lead.preferredDate || "Chưa chọn ngày",
        guestCount: lead.guestCount,
        estimatedRevenueVnd: lead.estimatedRevenueVnd,
        note: lead.note,
      },
    };

    const deliveryNotes: string[] = [];

    if (settings.webhook?.enabled !== false && webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(webhookSecret ? { "X-VeRung-Signature": webhookSecret } : {}),
          },
          body: JSON.stringify(outboundPayload),
        });
        if (res.ok) {
          lead.webhookDelivered = true;
          deliveryNotes.push(`Webhook OK (${res.status})`);
        } else {
          deliveryNotes.push(`Webhook HTTP ${res.status}`);
        }
      } catch (err) {
        deliveryNotes.push(`Webhook lỗi: ${err instanceof Error ? err.message : "unknown"}`);
      }
    }

    if (tgToken && tgChatId) {
      try {
        const text = [
          `🌲 *LEAD MỚI — VỀ RỪNG*`,
          `• Cung: *${lead.tourName}*`,
          `• Khách: ${lead.fullName || "Chưa nhập"} — \`${lead.phone}\``,
          `• Ngày dự kiến: ${lead.preferredDate || "Linh hoạt"} (${lead.guestCount} khách)`,
          lead.note ? `• Ghi chú: ${lead.note}` : null,
          `• Zalo: https://zalo.me/${lead.phone.replace(/^\+84/, "0")}`,
        ]
          .filter(Boolean)
          .join("\n");

        const tgRes = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: tgChatId,
            text,
            parse_mode: "Markdown",
          }),
        });
        if (tgRes.ok) {
          lead.webhookDelivered = true;
          deliveryNotes.push("Telegram OK");
        } else {
          deliveryNotes.push(`Telegram HTTP ${tgRes.status}`);
        }
      } catch (err) {
        deliveryNotes.push(`Telegram lỗi: ${err instanceof Error ? err.message : "unknown"}`);
      }
    }

    if (!webhookUrl && !tgToken) {
      deliveryNotes.push("Đã lưu vào Admin (chưa cấu hình URL Webhook)");
    }

    lead.webhookMessage = deliveryNotes.join(" · ");

    const leads = await getLeads();
    leads.unshift(lead);
    await saveLeads(leads);

    // Sync directly into SQLite Sale Lead Pipeline (auto round-robin assign to active Sale)
    try {
      createOpsLead({
        customerName: lead.fullName || "Khách Website",
        phone: lead.phone,
        tourSlug: lead.tourSlug,
        tourName: lead.tourName,
        preferredDate: lead.preferredDate,
        guestCount: lead.guestCount,
        source: "web",
        note: lead.note,
      });
    } catch {
      // non-blocking
    }

    return NextResponse.json({
      success: true,
      lead,
      message: "Đã nhận thông tin! Team Về Rừng sẽ liên hệ tư vấn lịch đi sớm nhất.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không thể xử lý yêu cầu." },
      { status: 500 }
    );
  }
}
