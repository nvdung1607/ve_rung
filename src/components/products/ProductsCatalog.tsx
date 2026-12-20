"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw, Search, ShoppingBag } from "lucide-react";
import type { GearProduct } from "@/types";
import { formatVnd } from "@/lib/utils";

export function ProductsCatalog({
  categories,
  products,
}: {
  categories: string[];
  products: GearProduct[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [maxPrice, setMaxPrice] = useState(2000000);
  const [sortBy, setSortBy] = useState("featured");

  const filtered = useMemo(() => {
    let list = products.filter((p) => p.priceVnd <= maxPrice);

    if (selectedCategory !== "all") {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") list = [...list].sort((a, b) => a.priceVnd - b.priceVnd);
    if (sortBy === "price-desc") list = [...list].sort((a, b) => b.priceVnd - a.priceVnd);

    return list;
  }, [products, query, selectedCategory, maxPrice, sortBy]);

  const resetFilters = () => {
    setQuery("");
    setSelectedCategory("all");
    setMaxPrice(2000000);
    setSortBy("featured");
  };

  return (
    <div className="bg-stone-bg pb-20">
      {/* Promo Banner (mirrors GLT's HOT DEALS banner) */}
      <section className="bg-topo-dark py-12 text-stone-bg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ember/20 px-3.5 py-1 font-mono text-xs font-semibold text-ember">
            <ShoppingBag className="h-3.5 w-3.5" />
            HOT DEALS · TRANG BỊ TREKKING CHUYÊN DỤNG
          </span>
          <h1 className="mt-3 font-serif text-3xl font-bold text-white sm:text-4xl">
            Sẵn Sàng Cho Mọi Hành Trình Về Rừng
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-stone-bg/80">
            Đồ trekking đã được đội ngũ leader kiểm chứng thực tế trên các đỉnh núi Tây Bắc. Kiểm
            tra tồn kho trực tiếp tại kho tổng Hà Nội.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Filter Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 space-y-5 rounded-3xl border border-stone-border bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-base font-bold text-forest-dark">Bộ lọc</h2>
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:text-ember"
                >
                  <RotateCcw className="h-3 w-3" />
                  Đặt lại
                </button>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm tên, mã SP..."
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-moss"
                />
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-bark">Danh mục</p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCategory === "all"
                        ? "bg-forest-dark text-white"
                        : "bg-stone-bg text-bark/85 hover:bg-moss/10"
                    }`}
                  >
                    Tất cả
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        selectedCategory === cat
                          ? "bg-ember text-white"
                          : "bg-stone-bg text-bark/85 hover:bg-moss/10"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-bark">Mức giá tối đa</span>
                  <span className="font-mono font-bold text-ember">{formatVnd(maxPrice)}</span>
                </div>
                <input
                  type="range"
                  min={100000}
                  max={2000000}
                  step={50000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-2 w-full accent-ember"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-bark">Sắp xếp</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full rounded-xl border border-stone-border bg-stone-bg/50 px-3 py-2.5 text-sm outline-none"
                >
                  <option value="featured">Nổi bật</option>
                  <option value="price-asc">Giá thấp đến cao</option>
                  <option value="price-desc">Giá cao đến thấp</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Right Product Grid */}
          <div className="lg:col-span-9">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-mono text-xs font-semibold text-moss">
                {filtered.length} sản phẩm
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-stone-border bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative h-56 overflow-hidden bg-stone-bg">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-forest-dark/80 px-2.5 py-0.5 font-mono text-xs font-semibold text-white backdrop-blur-sm">
                      {product.sku}
                    </span>
                    {product.stock <= 0 ? (
                      <span className="absolute right-3 top-3 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                        Tạm hết hàng
                      </span>
                    ) : (
                      <span className="absolute right-3 top-3 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-xs font-semibold text-white">
                        Còn {product.stock} SP
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-medium text-sage">{product.category}</p>
                      <h3 className="mt-1 line-clamp-2 font-serif text-lg font-bold text-forest-dark group-hover:text-moss">
                        {product.name}
                      </h3>
                    </div>

                    <div className="mt-4 flex items-baseline gap-2 border-t border-stone-border/60 pt-3">
                      <span className="font-mono text-lg font-bold text-ember">
                        {formatVnd(product.priceVnd)}
                      </span>
                      {product.originalPriceVnd && (
                        <span className="font-mono text-sm text-sage line-through">
                          {formatVnd(product.originalPriceVnd)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
