import { NextRequest, NextResponse } from "next/server";
import { isSignedIn } from "@/lib/admin/session";
import { isWriteConfigured } from "@/lib/admin/cma";
import { uploadAsset } from "@/lib/admin/assets";
import { MAX_VIDEO_BYTES, VIDEO_TYPES } from "@/lib/admin/video-upload";
import { LogError } from "@/lib/logger";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!(await isSignedIn())) {
    return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  }
  if (!isWriteConfigured()) {
    return NextResponse.json(
      { message: "Uploads are not set up yet. Ask a developer to add the Contentful token." },
      { status: 503 }
    );
  }

  let file: File | null = null;
  try {
    const form = await request.formData();
    const candidate = form.get("file");
    if (candidate instanceof File) file = candidate;
  } catch {
    return NextResponse.json(
      { message: "That video did not come through. It may be too large. Videos can be up to 4 MB, or paste a video link instead." },
      { status: 400 }
    );
  }

  if (!file) {
    return NextResponse.json({ message: "No video was attached." }, { status: 400 });
  }
  if (!VIDEO_TYPES.includes(file.type)) {
    return NextResponse.json({ message: "That file is not a video. Use MP4, MOV or WebM." }, { status: 415 });
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json(
      { message: "That video is larger than 4 MB. Paste a video link instead." },
      { status: 413 }
    );
  }

  try {
    const asset = await uploadAsset(await file.arrayBuffer(), file.name, file.type);
    return NextResponse.json(asset);
  } catch (error) {
    LogError("[/api/admin/video]", file.name, error);
    return NextResponse.json(
      { message: "That video could not be uploaded. Please try again." },
      { status: 502 }
    );
  }
}
