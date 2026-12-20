import Link from "next/link";
import { Mail, MapPin, Phone, Trees } from "lucide-react";
import type { SiteSettings } from "@/types";

export function Footer({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="relative border-t-4 border-ember bg-forest-dark text-stone-bg/85">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-moss text-ember">
                <Trees className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-stone-bg">
                  {settings.brandName}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.2em] text-stone-bg/60">
                  {settings.brandEnglish}
                </p>
              </div>
            </div>
            <p className="mt-4 font-serif text-base italic leading-relaxed text-stone-bg/80">
              &ldquo;{settings.slogan}&rdquo;
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">
              Khám phá
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#tours" className="hover:text-white">
                  Danh mục 28 cung trekking
                </Link>
              </li>
              <li>
                <Link href="/thoi-tiet" className="hover:text-white">
                  Dự báo thời tiết & Săn mây
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-white">
                  Cửa hàng đồ trekking
                </Link>
              </li>
              <li>
                <Link href="/nhat-ky" className="hover:text-white">
                  Nhật ký chuyến đi & Feedback
                </Link>
              </li>
              <li>
                <Link href="/danh-gia" className="hover:text-white">
                  Gửi cảm nhận sau chuyến đi
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-stone-bg/60 hover:text-white">
                  Đăng nhập nhân sự (Admin · Sale · Leader)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-ember">
              Liên hệ Về Rừng
            </h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-ember" />
                <a href={`tel:${settings.contact.zalo}`} className="hover:text-white">
                  Hotline / Zalo: {settings.contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-ember" />
                <a href={`mailto:${settings.contact.email}`} className="hover:text-white">
                  {settings.contact.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
                <span>{settings.contact.address}</span>
              </li>
            </ul>
            <div className="mt-5 flex gap-3">
              <a
                href={settings.contact.facebookUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-stone-bg/20 px-4 py-1.5 text-xs font-medium hover:border-ember hover:text-white"
              >
                Facebook
              </a>
              <a
                href={settings.contact.tiktokUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-stone-bg/20 px-4 py-1.5 text-xs font-medium hover:border-ember hover:text-white"
              >
                TikTok
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-stone-bg/10 pt-6 text-center text-sm text-stone-bg/55">
          © {new Date().getFullYear()} {settings.brandName} ({settings.brandEnglish}). All rights reserved.
        </div>
      </div>
    </footer>
  );
}
