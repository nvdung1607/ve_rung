export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
}

export function formatElevation(m: number | null): string {
  if (!m) return "Rừng & Suối";
  return new Intl.NumberFormat("vi-VN").format(m) + "m";
}

export function getDifficultyLabel(level: string): string {
  switch (level) {
    case "nhe-nhang":
      return "Nhẹ nhàng";
    case "vua-suc":
      return "Vừa sức";
    case "thu-thach":
      return "Thử thách";
    default:
      return "Vừa sức";
  }
}

export function normalizeVietnamesePhone(phone: string): string {
  return phone.replace(/[\s.\-()]/g, "").trim();
}

export function isValidVietnamesePhone(phone: string): boolean {
  const cleaned = normalizeVietnamesePhone(phone);
  return /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(cleaned);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}
