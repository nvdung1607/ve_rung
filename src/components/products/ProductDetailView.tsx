"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, MessageCircle, Package } from "lucide-react";
import type { GearProduct, SiteSettings } from "@/types";
import { formatVnd } from "@/lib/utils";

export function ProductDetailView({
  product,
  settings,
}: {
  product: GearProduct;
  settings: SiteSettings;
}) {
  const allImages = product.gallery?.length ? product.gallery : [product.image];
  const [activeImg, setActiveImg] = useState(allImages[0]);
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || "");
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || "");

  return (
    <div className="bg-stone-bg pb-20 pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2 text-xs text-sage">
          <Link
            href="/products"
            className="inline-flex items-center gap-1 font-semibold text-forest-dark hover:text-ember"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Cửa hàng
          </Link>
          <span>/</span>
          <span>{product.category}</span>
          <span>/</span>
          <span className="font-mono text-forest-dark">{product.sku}</span>
        </div>

        <div className="grid gap-8 rounded-3xl border border-stone-border bg-white p-6 sm:p-8 lg:grid-cols-12">
          {/* Left gallery */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-stone-border bg-stone-bg">
              <img
                src={activeImg}
                alt={product.name}
                className="h-[380px] w-full object-cover"
              />
            </div>
            {allImages.length > 1 && (
              <div className="mt-3 flex gap-2">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(img)}
                    className={`h-16 w-20 overflow-hidden rounded-xl border-2 ${
                      img === activeImg ? "border-ember" : "border-transparent opacity-70"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right details */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <span className="inline-block rounded-full bg-stone-bg px-3 py-1 font-mono text-xs font-semibold text-moss">
                Mã SP: {product.sku}
              </span>
              <h1 className="mt-3 font-serif text-2xl font-bold text-forest-dark sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-ember">
                  {formatVnd(product.priceVnd)}
                </span>
                {product.originalPriceVnd && (
                  <span className="font-mono text-base text-sage line-through">
                    {formatVnd(product.originalPriceVnd)}
                  </span>
                )}
              </div>

              {/* Color selector */}
              {product.colors.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-semibold text-bark">
                    Màu sắc: <span className="text-moss">{selectedColor}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedColor(c)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                          selectedColor === c
                            ? "border-ember bg-ember/10 font-semibold text-forest-dark"
                            : "border-stone-border bg-stone-bg/50 text-bark"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size selector */}
              {product.sizes.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-semibold text-bark">
                    Kích cỡ: <span className="text-moss">{selectedSize}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSize(s)}
                        className={`rounded-xl border px-3.5 py-1.5 font-mono text-xs font-semibold ${
                          selectedSize === s
                            ? "border-forest-dark bg-forest-dark text-white"
                            : "border-stone-border bg-stone-bg/50 text-bark"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Live stock box (mirrors GLT's "Đang có sẵn X sản phẩm Tại kho tổng") */}
              <div
                className={`mt-6 flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-medium ${
                  product.stock > 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-900"
                }`}
              >
                {product.stock > 0 ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      Đang có sẵn <strong>{product.stock} sản phẩm</strong> tại kho tổng Hà Nội
                    </span>
                  </>
                ) : (
                  <>
                    <Package className="h-4 w-4 shrink-0 text-red-600" />
                    <span>Sản phẩm tạm hết hàng — nhắn Zalo để đặt trước đợt về tiếp theo</span>
                  </>
                )}
              </div>

              <p className="mt-5 text-[15px] leading-relaxed text-bark/85">
                {product.description}
              </p>
            </div>

            <div className="mt-8 border-t border-stone-border pt-5">
              <a
                href={`https://zalo.me/${settings.contact.zalo}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ember py-3.5 text-sm font-semibold text-white shadow-md hover:bg-ember-dark"
              >
                <MessageCircle className="h-4 w-4" />
                Nhắn Zalo đặt mua / thử đồ ({settings.contact.phone})
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
