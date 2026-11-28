import { NextRequest } from "next/server";
import { headUpload, serveUpload } from "@/lib/serve-upload";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Internal media endpoint. Middleware rewrites /uploads/* → /api/media/*
 * so new files work without a Next.js restart (public/ static cache bypass).
 * Supports Accept-Ranges / HTTP 206 for progressive video playback.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return serveUpload(params.path, req);
}

export async function HEAD(
  _req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return headUpload(params.path);
}
