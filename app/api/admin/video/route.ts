import { NextRequest, NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { isSignedIn } from "@/lib/admin/session";
import { isWriteConfigured } from "@/lib/admin/cma";
import { publishRemoteFile } from "@/lib/admin/assets";
import { VIDEO_TYPES, isStagedVideoUrl } from "@/lib/admin/video-upload";
import { LogError } from "@/lib/logger";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  if (!(await isSignedIn())) {
    return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  }
  if (!isWriteConfigured()) {
    return NextResponse.json({ message: "Uploads are not set up yet." }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    url?: unknown;
    fileName?: unknown;
    contentType?: unknown;
  };

  if (!isStagedVideoUrl(body.url)) {
    return NextResponse.json({ message: "That upload could not be found. Please try again." }, { status: 400 });
  }
  const staged = body.url;
  const contentType = typeof body.contentType === "string" && VIDEO_TYPES.includes(body.contentType) ? body.contentType : null;
  const fileName =
    typeof body.fileName === "string" && body.fileName.trim() ? body.fileName.trim().slice(0, 120) : "video.mp4";

  try {
    if (!contentType) {
      return NextResponse.json({ message: "That file is not a video we can use." }, { status: 400 });
    }
    const asset = await publishRemoteFile(staged, fileName, contentType, 240000);
    return NextResponse.json(asset);
  } catch (error) {
    LogError("[/api/admin/video]", fileName, error);
    return NextResponse.json(
      { message: "The video uploaded but could not be saved. Please try again." },
      { status: 502 }
    );
  } finally {
    await del(staged).catch((error) => LogError("[/api/admin/video cleanup]", error));
  }
}
