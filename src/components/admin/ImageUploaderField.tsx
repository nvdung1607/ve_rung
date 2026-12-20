"use client";

import { useState } from "react";
import { Loader2, Upload } from "lucide-react";

export function ImageUploaderField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload thất bại");
      } else {
        onChange(data.url);
      }
    } catch {
      setError("Lỗi upload ảnh");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-bark">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Dán link ảnh hoặc bấm tải ảnh lên..."
          className="flex-1 rounded-xl border border-stone-border bg-white px-3 py-2 text-xs outline-none focus:border-moss"
        />
        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-forest-dark px-3.5 py-2 text-xs font-semibold text-white hover:bg-moss">
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {uploading ? "Đang tải..." : "Tải ảnh lên"}
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
      </div>
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
      {value && (
        <img
          src={value}
          alt={label}
          className="mt-2 h-28 w-48 rounded-xl border border-stone-border object-cover"
        />
      )}
    </div>
  );
}
