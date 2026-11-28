import { NextRequest, NextResponse } from "next/server";
import { createReadStream, existsSync, statSync } from "fs";
import { Readable } from "stream";
import { contentTypeFor, resolveUploadPath } from "@/lib/uploads";

const CACHE =
  "public, max-age=86400, immutable";

function baseHeaders(filename: string, size: number): Record<string, string> {
  return {
    "Content-Type": contentTypeFor(filename),
    "Accept-Ranges": "bytes",
    "Cache-Control": CACHE,
    "X-Content-Type-Options": "nosniff",
    "Content-Length": String(size),
  };
}

function parseRange(
  rangeHeader: string | null,
  size: number
): { start: number; end: number } | null {
  if (!rangeHeader || !rangeHeader.startsWith("bytes=")) return null;
  // Support a single range only (browsers for video).
  const part = rangeHeader.slice("bytes=".length).split(",")[0]?.trim();
  if (!part) return null;
  const m = /^(\d*)-(\d*)$/.exec(part);
  if (!m) return null;
  let start: number;
  let end: number;
  if (m[1] === "" && m[2] === "") return null;
  if (m[1] === "") {
    // suffix: bytes=-N
    const suffix = parseInt(m[2], 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === "" ? size - 1 : parseInt(m[2], 10);
  }
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end < start ||
    start >= size
  ) {
    return null;
  }
  end = Math.min(end, size - 1);
  return { start, end };
}

export async function serveUpload(
  segments: string[],
  req?: NextRequest | Request
) {
  const filePath = resolveUploadPath(segments);
  if (!filePath || !existsSync(filePath)) {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }

  let stat;
  try {
    stat = statSync(filePath);
  } catch {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }
  if (!stat.isFile()) {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }

  const filename = segments[segments.length - 1] || "file";
  const size = stat.size;
  const rangeHeader =
    req && "headers" in req ? req.headers.get("range") : null;
  const range = parseRange(rangeHeader, size);

  if (rangeHeader && !range) {
    return new NextResponse(null, {
      status: 416,
      headers: {
        "Content-Range": `bytes */${size}`,
        "Accept-Ranges": "bytes",
      },
    });
  }

  if (range) {
    const { start, end } = range;
    const chunkSize = end - start + 1;
    const nodeStream = createReadStream(filePath, { start, end });
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    return new NextResponse(webStream, {
      status: 206,
      headers: {
        ...baseHeaders(filename, chunkSize),
        "Content-Length": String(chunkSize),
        "Content-Range": `bytes ${start}-${end}/${size}`,
      },
    });
  }

  const nodeStream = createReadStream(filePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;
  return new NextResponse(webStream, {
    status: 200,
    headers: baseHeaders(filename, size),
  });
}

export function headUpload(segments: string[]) {
  const filePath = resolveUploadPath(segments);
  if (!filePath || !existsSync(filePath)) {
    return new NextResponse(null, { status: 404 });
  }
  try {
    const stat = statSync(filePath);
    if (!stat.isFile()) return new NextResponse(null, { status: 404 });
    const filename = segments[segments.length - 1] || "file";
    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Type": contentTypeFor(filename),
        "Content-Length": String(stat.size),
        "Accept-Ranges": "bytes",
        "Cache-Control": CACHE,
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
