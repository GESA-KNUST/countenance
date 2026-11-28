import { NextRequest, NextResponse } from "next/server";
import { isSignedIn } from "@/lib/admin/session";
import { isWriteConfigured } from "@/lib/admin/cma";
import { publishUpload } from "@/lib/admin/assets";
import { VIDEO_TYPES, isValidTicket, revokeVideoTicket } from "@/lib/admin/video-upload";
import { LogError } from "@/lib/logger";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!(await isSignedIn())) {
    return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  }
  if (!isWriteConfigured()) {
    return NextResponse.json({ message: "Uploads are not set up yet." }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    ticket?: unknown;
    uploadId?: unknown;
    fileName?: unknown;
    contentType?: unknown;
  };

  if (!isValidTicket(body.ticket)) {
    return NextResponse.json({ message: "That upload has expired. Please try again." }, { status: 400 });
  }
  const ticket = body.ticket;

  const uploadId = typeof body.uploadId === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(body.uploadId) ? body.uploadId : null;
  const contentType = typeof body.contentType === "string" && VIDEO_TYPES.includes(body.contentType) ? body.contentType : null;
  const fileName =
    typeof body.fileName === "string" && body.fileName.trim() ? body.fileName.trim().slice(0, 120) : "video.mp4";

  try {
    if (!uploadId || !contentType) {
      return NextResponse.json({ message: "That file is not a video we can use." }, { status: 400 });
    }
    const asset = await publishUpload(uploadId, fileName, contentType, 50000);
    return NextResponse.json(asset);
  } catch (error) {
    LogError("[/api/admin/video]", fileName, error);
    return NextResponse.json(
      { message: "The video uploaded but could not be saved. Please try again." },
      { status: 502 }
    );
  } finally {
    await revokeVideoTicket(ticket).catch((error) => LogError("[/api/admin/video revoke]", error));
  }
}
