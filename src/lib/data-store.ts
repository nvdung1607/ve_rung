import fs from "fs/promises";
import path from "path";
import type {
  ConsultationLead,
  CustomerFeedback,
  ElevationPoint,
  GearProduct,
  Peak3D,
  SiteSettings,
  Tour,
  TourFaq,
  TourItineraryDay,
  TripStory,
  WeatherPeak,
} from "@/types";

const DATA_DIR = path.join(process.cwd(), "data");

const CURATED_MOUNTAIN_IMAGES = [
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1542224566-6e85f2e6772f?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1491555103944-7c647fd857e6?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=1400&q=80",
];

async function readJson<T>(filename: string): Promise<T> {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

async function writeJson(filename: string, data: unknown): Promise<void> {
  const filePath = path.join(DATA_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

function buildDefaultElevationProfile(tour: Tour): ElevationPoint[] {
  const peak = tour.elevationM ?? 1100;
  const base = Math.max(250, Math.round(peak * 0.42));
  const dist = tour.distanceKm ?? 14;
  const half = Number((dist / 2).toFixed(1));

  return [
    { km: 0, altitudeM: base, label: "Điểm xuất phát", terrain: "Chân núi / Bản làng" },
    {
      km: Number((half * 0.35).toFixed(1)),
      altitudeM: Math.round(base + (peak - base) * 0.32),
      label: "Rừng nguyên sinh",
      terrain: "Đường mòn đất & suối nhỏ",
    },
    {
      km: Number((half * 0.72).toFixed(1)),
      altitudeM: Math.round(base + (peak - base) * 0.7),
      label: tour.durationDays > 1 ? "Lán nghỉ đêm" : "Điểm dừng nghỉ trưa",
      terrain: "Sống núi & rừng trúc",
    },
    {
      km: half,
      altitudeM: peak,
      label: `Đỉnh ${tour.name}`,
      terrain: "Chóp đỉnh · Săn mây",
    },
    {
      km: Number((half + half * 0.5).toFixed(1)),
      altitudeM: Math.round(base + (peak - base) * 0.45),
      label: "Đường xuống núi",
      terrain: "Dốc rừng mát mẻ",
    },
    {
      km: dist,
      altitudeM: base,
      label: "Kết thúc cung",
      terrain: "Bản làng · Tắm lá thuốc",
    },
  ];
}

function buildDefaultItinerary(tour: Tour): TourItineraryDay[] {
  if (tour.durationDays <= 1) {
    return [
      {
        dayLabel: "Trong ngày",
        title: `Chinh phục ${tour.name} & trở về Hà Nội`,
        timeline: [
          { time: "05:30", activity: "Đón đoàn tại điểm hẹn Hà Nội, di chuyển tới chân núi." },
          { time: "08:00", activity: "Gặp leader & porter bản địa, khởi động kỹ và bắt đầu hành trình vào rừng." },
          { time: "12:00", activity: `Chạm đỉnh ${tour.name}, nghỉ trưa giữa rừng với cơm nắm, thịt nướng và trà nóng.` },
          { time: "13:30", activity: "Thu gom toàn bộ rác sinh hoạt (Leave No Trace) và bắt đầu xuống núi." },
          { time: "16:30", activity: "Về tới chân núi, nghỉ ngơi uống nước, lên xe trở về Hà Nội." },
        ],
      },
    ];
  }

  const days: TourItineraryDay[] = [
    {
      dayLabel: "Đêm trước ngày 1",
      title: "Khởi hành từ Hà Nội lên vùng cao",
      timeline: [
        { time: "21:30", activity: "Tập trung tại Hà Nội, lên xe giường nằm / xe 16 chỗ di chuyển lên điểm tập kết." },
      ],
    },
    {
      dayLabel: "Ngày 1",
      title: `Xuyên rừng nguyên sinh — Lên lán nghỉ ${tour.name}`,
      timeline: [
        { time: "06:00", activity: "Ăn sáng, gửi đồ không cần thiết, kiểm tra giày và balo cùng leader." },
        { time: "08:00", activity: "Bắt đầu trekking qua bản làng, rừng thảo quả và những con dốc đầu tiên." },
        { time: "12:00", activity: "Dừng ăn trưa picnic giữa rừng, nghỉ ngơi nạp năng lượng." },
        { time: "16:30", activity: "Tới lán nghỉ trên núi, thay đồ giữ ấm, ngắm hoàng hôn." },
        { time: "18:30", activity: "Quây quần bên bếp củi thưởng thức bữa tối nóng hổi cùng trà gừng." },
      ],
    },
    {
      dayLabel: "Ngày 2",
      title: `Săn mây bình minh — Chạm đỉnh ${tour.name}`,
      timeline: [
        { time: "04:30", activity: "Thức dậy ăn sáng nhẹ, đeo đèn pin xuất phát lên đỉnh đón bình minh." },
        { time: "06:30", activity: `Chạm đỉnh ${tour.name}${tour.elevationM ? ` (${tour.elevationM}m)` : ""}, săn mây và lưu lại khoảnh khắc đáng nhớ.` },
        { time: "08:30", activity: "Quay về lán thu dọn hành lý, tiếp tục hành trình xuống núi." },
        { time: "15:30", activity: "Về tới bản, tắm nước lá người Dao, ăn bữa liên hoan chia tay trước khi lên xe về Hà Nội." },
      ],
    },
  ];

  if (tour.durationDays >= 3) {
    days.splice(2, 0, {
      dayLabel: "Ngày 2 (Chặng đỉnh)",
      title: `Vượt sống núi chinh phục chóp ${tour.name}`,
      timeline: [
        { time: "05:00", activity: "Ăn sáng nóng tại lán, mang theo balo nhẹ chứa nước và áo gió." },
        { time: "09:30", activity: `Chạm mốc đỉnh ${tour.name}, nghỉ ngơi ngắm biển mây và chụp ảnh.` },
        { time: "16:00", activity: "Quay về lán nghỉ đêm thứ 2, thư giãn bên bếp lửa." },
      ],
    });
    days[3].dayLabel = "Ngày 3";
    days[3].title = "Xuống núi — Tắm lá thuốc & trở về Hà Nội";
  }

  return days;
}

const DEFAULT_INCLUDED = [
  "Xe đưa đón trọn gói 2 chiều từ Hà Nội (xe giường nằm hoặc xe 16 chỗ đời mới)",
  "Leader Về Rừng giàu kinh nghiệm & Porter bản địa mang đồ chung, nấu ăn",
  "Toàn bộ bữa ăn theo lịch trình, nước uống lọc và trà gừng nóng trên lán",
  "Chi phí lán nghỉ trên núi, túi ngủ sạch, đệm cách nhiệt",
  "Bảo hiểm du lịch mạo hiểm mức trách nhiệm cao & bộ sơ cứu y tế chuyên dụng",
  "Áo mưa, găng tay bảo hộ, nước điện giải và gậy trekking mượn miễn phí",
];

const DEFAULT_EXCLUDED = [
  "Chi phí cá nhân ngoài chương trình và đồ uống có cồn gọi thêm",
  "Thuê porter riêng mang balo cá nhân (nếu bạn muốn đi nhẹ tay hoàn toàn)",
  "Thuế VAT (nếu yêu cầu xuất hóa đơn công ty)",
];

const DEFAULT_FAQS: TourFaq[] = [
  {
    question: "Người mới chưa từng đi trekking có tham gia được không?",
    answer:
      "Với các cung độ khó từ 3/10 đến 6/10, người mới hoàn toàn đi được nếu chuẩn bị thể lực nhẹ trước 1–2 tuần (chạy bộ/leo cầu thang). Leader Về Rừng luôn phân phối nhịp đi phù hợp cho từng người.",
  },
  {
    question: "Mình cần chuẩn bị đồ cá nhân gì trước khi lên rừng?",
    answer:
      "Chỉ cần giày trekking có độ bám tốt (hoặc giày chạy trail), balo 20–30L có đai trợ lực, áo khoác giữ ấm/chống gió, 2 bộ quần áo nhanh khô và đèn pin đội đầu. Sau khi đăng ký, team sẽ gửi checklist chi tiết.",
  },
  {
    question: "Chính sách đặt cọc và hoàn/hủy tour như thế nào?",
    answer:
      "Bạn chỉ cần cọc 50% để giữ chỗ (giới hạn tối đa 12 khách/đoàn). Trường hợp bất khả kháng báo trước 7 ngày được bảo lưu cọc sang chuyến khác miễn phí.",
  },
  {
    question: "Nếu thời tiết xấu hoặc mưa lớn thì sao?",
    answer:
      "Về Rừng theo dõi sát dữ liệu khí tượng ECMWF/GFS theo từng đỉnh. Nếu có cảnh báo nguy hiểm (bão, sạt lở), đoàn sẽ chủ động dời lịch hoặc hoàn 100% cọc để đảm bảo an toàn tuyệt đối.",
  },
];

function hydrateTour(tour: Tour, index: number): Tour {
  const poolLen = CURATED_MOUNTAIN_IMAGES.length;
  const defaultImg = CURATED_MOUNTAIN_IMAGES[index % poolLen];
  const defaultGallery = Array.from({ length: 8 }, (_, offset) =>
    CURATED_MOUNTAIN_IMAGES[(index + offset * 2) % poolLen]
  );

  return {
    ...tour,
    subtitle:
      tour.subtitle ||
      `Hành trình ${tour.durationLabel} về với thiên nhiên nguyên bản tại ${tour.region}`,
    coverImage: tour.coverImage || defaultImg,
    gallery: tour.gallery && tour.gallery.length > 0 ? tour.gallery : defaultGallery,
    description:
      tour.description ||
      `${tour.name} mang đến trải nghiệm tách biệt hoàn toàn khỏi nhịp sống phố thị. Đi qua những tán rừng nguyên sinh, con dốc phủ rêu và đón luồng gió lạnh nơi vùng cao ${tour.region}, đây là chuyến đi để đôi chân tìm lại nhịp đập nguyên bản của thiên nhiên.`,
    leaderNote:
      tour.leaderNote ||
      `Nên ngủ đủ giấc trước ngày xuất phát, mang giày đã đi quen chân để tránh phồng rộp và chuẩn bị một chiếc áo gió nhẹ vì nhiệt độ trên cao giảm nhanh sau 17h.`,
    elevationProfile:
      tour.elevationProfile && tour.elevationProfile.length > 0
        ? tour.elevationProfile
        : buildDefaultElevationProfile(tour),
    itinerary:
      tour.itinerary && tour.itinerary.length > 0
        ? tour.itinerary
        : buildDefaultItinerary(tour),
    included: tour.included && tour.included.length > 0 ? tour.included : DEFAULT_INCLUDED,
    excluded: tour.excluded && tour.excluded.length > 0 ? tour.excluded : DEFAULT_EXCLUDED,
    faqs: tour.faqs && tour.faqs.length > 0 ? tour.faqs : DEFAULT_FAQS,
  };
}

// --- TOURS ---
export async function getTours(): Promise<Tour[]> {
  const file = await readJson<{ tours: Tour[]; [k: string]: unknown }>("tours.json");
  return file.tours.map((t, idx) => hydrateTour(t, idx));
}

export async function getTourBySlug(slug: string): Promise<Tour | null> {
  const tours = await getTours();
  return tours.find((t) => t.slug === slug) ?? null;
}

export async function saveTours(tours: Tour[]): Promise<void> {
  const file = await readJson<{ tours: Tour[]; [k: string]: unknown }>("tours.json");
  await writeJson("tours.json", {
    ...file,
    meta: {
      ...(typeof file.meta === "object" && file.meta ? file.meta : {}),
      totalTours: tours.length,
      updatedAt: new Date().toISOString(),
    },
    tours,
  });
}

// --- SITE SETTINGS ---
export async function getSiteSettings(): Promise<SiteSettings> {
  return readJson<SiteSettings>("site-settings.json");
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  await writeJson("site-settings.json", settings);
}

// --- PEAKS ---
export async function getWeatherPeaks(): Promise<WeatherPeak[]> {
  const file = await readJson<{ peaks: WeatherPeak[] }>("peaks-weather.json");
  return file.peaks;
}

export async function get3DPeaks(): Promise<Peak3D[]> {
  const file = await readJson<{ peaks: Peak3D[] }>("peaks-3d.json");
  return file.peaks;
}

// --- TRIP STORIES ---
export async function getTripStories(): Promise<TripStory[]> {
  const file = await readJson<{ stories: TripStory[] }>("trip-stories.json");
  return file.stories;
}

export async function getTripStoryBySlug(slug: string): Promise<TripStory | null> {
  const stories = await getTripStories();
  return stories.find((s) => s.slug === slug) ?? null;
}

export async function saveTripStories(stories: TripStory[]): Promise<void> {
  await writeJson("trip-stories.json", { stories });
}

// --- FEEDBACKS ---
export async function getFeedbacks(): Promise<CustomerFeedback[]> {
  const file = await readJson<{ feedbacks: CustomerFeedback[] }>("feedbacks.json");
  return file.feedbacks;
}

export async function saveFeedbacks(feedbacks: CustomerFeedback[]): Promise<void> {
  await writeJson("feedbacks.json", { feedbacks });
}

// --- LEADS ---
export async function getLeads(): Promise<ConsultationLead[]> {
  const file = await readJson<{ leads: ConsultationLead[] }>("leads.json");
  return file.leads;
}

export async function saveLeads(leads: ConsultationLead[]): Promise<void> {
  await writeJson("leads.json", { leads });
}

// --- PRODUCTS (GEAR SHOP) ---
export async function getProductsData(): Promise<{
  categories: string[];
  products: GearProduct[];
}> {
  return readJson<{ categories: string[]; products: GearProduct[] }>("products.json");
}

export async function getProductById(id: string): Promise<GearProduct | null> {
  const { products } = await getProductsData();
  return products.find((p) => p.id === id) ?? null;
}

export async function saveProducts(products: GearProduct[]): Promise<void> {
  const current = await getProductsData();
  await writeJson("products.json", { ...current, products });
}
