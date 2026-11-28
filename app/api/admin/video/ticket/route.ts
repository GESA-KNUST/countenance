import { NextRequest, NextResponse } from "next/server";
import { currentManager } from "@/lib/admin/session";
import { isWriteConfigured } from "@/lib/admin/cma";
import { rateLimit } from "@/lib/admin/rate-limit";
import { createVideoTicket, isValidTicket, revokeVideoTicket } from "@/lib/admin/video-upload";
import { LogError } from "@/lib/logger";

export async function POST() {
  const who = await currentManager();
  if (!who) {
    return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  }
  if (!isWriteConfigured()) {
    return NextResponse.json(
      { message: "Uploads are not set up yet. Ask a developer to add the Contentful token." },
      { status: 503 }
    );
  }

  const limit = rateLimit(`video-ticket:${who.email}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: "Too many video uploads for now. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const ticket = await createVideoTicket();
    return NextResponse.json(ticket, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    LogError("[/api/admin/video/ticket]", error);
    return NextResponse.json(
      { message: "Video uploads are not available right now. You can paste a video link instead." },
      { status: 502 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await currentManager())) {
    return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { ticket?: unknown };
  if (!isValidTicket(body.ticket)) {
    return NextResponse.json({ message: "Nothing to cancel." }, { status: 400 });
  }

  try {
    await revokeVideoTicket(body.ticket);
    return NextResponse.json({ ok: true });
  } catch (error) {
    LogError("[/api/admin/video/ticket DELETE]", error);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
