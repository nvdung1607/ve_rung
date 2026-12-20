export interface ElevationPoint {
  km: number;
  altitudeM: number;
  label?: string;
  terrain?: string;
}

export interface TourItineraryDay {
  dayLabel: string;
  title: string;
  timeline: { time: string; activity: string }[];
}

export interface TourFaq {
  question: string;
  answer: string;
}

export interface Tour {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  elevationM: number | null;
  durationLabel: string;
  durationDays: number;
  difficultyScore: number;
  difficultyLevel: "nhe-nhang" | "vua-suc" | "thu-thach";
  difficultyCategories?: string[];
  priceVnd: number;
  originalPriceVnd: number | null;
  depositPercent: number;
  maxGuests: number;
  distanceKm: number | null;
  region: string;
  coordinates: { lat: number; lon: number };
  badges: string[];
  listedOnHomepage: boolean;
  in3DExplorer: boolean;
  weatherPeakSlug: string | null;
  coverImage?: string;
  gallery?: string[];
  description?: string;
  leaderNote?: string;
  elevationProfile?: ElevationPoint[];
  itinerary?: TourItineraryDay[];
  included?: string[];
  excluded?: string[];
  faqs?: TourFaq[];
}

export interface WeatherPeak {
  slug: string;
  name: string;
  elevationM: number;
  lat: number;
  lon: number;
  region: string;
  isDefault: boolean;
  linkedTourSlugs: string[];
}

export interface Peak3D {
  order: number;
  name: string;
  elevationM: number;
  distanceKm: number;
  tourSlugs: string[];
  multiTourBadge: string | null;
}

export interface TripStory {
  id: string;
  slug: string;
  tourSlug: string;
  tourName: string;
  title: string;
  tripDate: string;
  weatherSummary: string;
  guestCount: number;
  coverImage: string;
  summary: string;
  content: string;
  gallery: { url: string; caption?: string }[];
  featured: boolean;
}

export interface CustomerFeedback {
  id: string;
  authorName: string;
  tourSlug: string;
  tourName: string;
  tripDate: string;
  rating: number;
  quote: string;
  photos: string[];
  source: "facebook" | "zalo" | "website";
  featured: boolean;
}

export interface ConsultationLead {
  id: string;
  tourSlug: string;
  tourName: string;
  fullName: string;
  phone: string;
  preferredDate: string;
  guestCount: number;
  note: string;
  estimatedRevenueVnd: number;
  status: "new" | "contacted" | "booked" | "cancelled";
  webhookDelivered: boolean;
  webhookMessage?: string;
  createdAt: string;
}

export interface GearProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  priceVnd: number;
  originalPriceVnd: number | null;
  stock: number;
  colors: string[];
  sizes: string[];
  image: string;
  gallery: string[];
  description: string;
}

export interface SiteSettings {
  brandName: string;
  brandEnglish: string;
  slogan: string;
  heroBadge: string;
  heroHeadline: string;
  heroImage: string;
  stats: { label: string; value: string }[];
  contact: {
    phone: string;
    zalo: string;
    email: string;
    address: string;
    facebookUrl: string;
    tiktokUrl: string;
    facebookReviewUrl: string;
  };
  webhook: {
    url: string;
    secret: string;
    telegramBotToken: string;
    telegramChatId: string;
    enabled: boolean;
  };
  philosophy: { title: string; description: string }[];
}
