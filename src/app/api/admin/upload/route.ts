import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { isAdminAuthenticated } from "@/lib/admin-auth";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15MB input limit before compression
const MAX_WIDTH = 1600;
const WEBP_QUALITY = 82;

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Không tìm thấy file ảnh." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh JPG, PNG, WebP, GIF, AVIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Ảnh vượt quá giới hạn 15MB." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const inputBuffer = Buffer.from(bytes);
    const origExt = path.extname(file.name) || ".jpg";
    const base = path
      .basename(file.name, origExt)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .slice(0, 40);

    let outputBuffer: Buffer;
    let outputExt: string;

    if (file.type === "image/gif") {
      // Preserve animated GIFs untouched
      outputBuffer = inputBuffer;
      outputExt = ".gif";
    } else {
      // Auto-rotate EXIF, resize max width 1600px (no enlargement), convert to WebP ~82%
      outputBuffer = await sharp(inputBuffer)
        .rotate()
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 4 })
        .toBuffer();
      outputExt = ".webp";
    }

    const filename = `${Date.now()}-${base || "image"}${outputExt}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), outputBuffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/${filename}`,
      originalSize: inputBuffer.length,
      optimizedSize: outputBuffer.length,
      format: outputExt.slice(1),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
