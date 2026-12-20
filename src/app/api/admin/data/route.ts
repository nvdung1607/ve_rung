import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getFeedbacks,
  getLeads,
  getProductsData,
  getSiteSettings,
  getTours,
  getTripStories,
  saveFeedbacks,
  saveLeads,
  saveProducts,
  saveSiteSettings,
  saveTours,
  saveTripStories,
} from "@/lib/data-store";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [settings, tours, stories, feedbacks, leads, productsData] = await Promise.all([
    getSiteSettings(),
    getTours(),
    getTripStories(),
    getFeedbacks(),
    getLeads(),
    getProductsData(),
  ]);

  return NextResponse.json({
    settings,
    tours,
    stories,
    feedbacks,
    leads,
    products: productsData.products,
  });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { section, data } = body;

    switch (section) {
      case "settings":
        await saveSiteSettings(data);
        break;
      case "tours":
        await saveTours(data);
        break;
      case "stories":
        await saveTripStories(data);
        break;
      case "feedbacks":
        await saveFeedbacks(data);
        break;
      case "leads":
        await saveLeads(data);
        break;
      case "products":
        await saveProducts(data);
        break;
      default:
        return NextResponse.json({ error: "Invalid section" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save" },
      { status: 500 }
    );
  }
}
