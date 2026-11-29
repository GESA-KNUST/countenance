import { NextRequest, NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentManager } from "@/lib/admin/session";
import { isWriteConfigured } from "@/lib/admin/cma";
import { rateLimit } from "@/lib/admin/rate-limit";
import { MAX_VIDEO_BYTES, VIDEO_TYPES, isVideoStagingConfigured } from "@/lib/admin/video-upload";
import { LogError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const who = await currentManager();
  if (!who) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  if (!isWriteConfigured() || !isVideoStagingConfigured()) {
    return NextResponse.json(
      { error: "Video uploads are not set up yet. Ask a developer to connect Vercel Blob to the project." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body || body.type !== "blob.generate-client-token") {
    return NextResponse.json({ error: "Unexpected request." }, { status: 400 });
  }

  const limit = rateLimit(`video-stage:${who.email}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many video uploads for now. Please try again later." }, { status: 429 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("video-staging/")) throw new Error("Unexpected upload path");
        return {
          allowedContentTypes: VIDEO_TYPES,
          maximumSizeInBytes: MAX_VIDEO_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 60 * 60 * 1000,
        };
      },
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    LogError("[/api/admin/video/stage]", error);
    return NextResponse.json({ error: "Video uploads are not available right now. Please try again." }, { status: 502 });
  }
}
