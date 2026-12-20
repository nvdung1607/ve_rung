import { NextRequest, NextResponse } from "next/server";
import { getFeedbacks, getTours, saveFeedbacks } from "@/lib/data-store";
import type { CustomerFeedback } from "@/types";

export async function GET() {
  const feedbacks = await getFeedbacks();
  return NextResponse.json({ feedbacks });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authorName = String(body.authorName || "").trim();
    const quote = String(body.quote || "").trim();
    if (!authorName || quote.length < 10) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên và chia sẻ cảm nhận (ít nhất 10 ký tự)." },
        { status: 400 }
      );
    }

    const tours = await getTours();
    const tour = tours.find((t) => t.slug === body.tourSlug);

    const feedback: CustomerFeedback = {
      id: `fb_${Date.now()}`,
      authorName,
      tourSlug: tour?.slug || String(body.tourSlug || ""),
      tourName: tour?.name || String(body.tourName || "Chuyến đi Về Rừng"),
      tripDate:
        String(body.tripDate || "").trim() ||
        `Tháng ${new Date().getMonth() + 1}/${new Date().getFullYear()}`,
      rating: Math.max(1, Math.min(5, Number(body.rating) || 5)),
      quote,
      photos: Array.isArray(body.photos) ? body.photos.filter(Boolean) : [],
      source: "website",
      featured: true,
    };

    const feedbacks = await getFeedbacks();
    feedbacks.unshift(feedback);
    await saveFeedbacks(feedbacks);

    return NextResponse.json({ success: true, feedback });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không thể gửi đánh giá." },
      { status: 500 }
    );
  }
}
