import { createHmac, timingSafeEqual } from "node:crypto";
import { UPLOAD_BASE, managementToken } from "./cma";

export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"];

const TICKET_MINUTES = 120;
const TOKEN_NAME = "Website video upload (expires on its own)";
const USER_API = "https://api.contentful.com/users/me/access_tokens";

const ROOT_SECRET = process.env.ADMIN_SESSION_SECRET;
const SECRET = ROOT_SECRET
  ? createHmac("sha256", ROOT_SECRET).update("video-upload-ticket-v1").digest("hex")
  : null;

function sign(payload: string) {
  if (!SECRET) throw new Error("ADMIN_SESSION_SECRET is not set");
  return createHmac("sha256", SECRET).update(payload).digest("hex");
}

function sameText(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export interface VideoTicket {
  token: string;
  ticket: string;
  uploadUrl: string;
  maxBytes: number;
  types: string[];
}

export async function createVideoTicket(): Promise<VideoTicket> {
  const expiresAt = new Date(Date.now() + TICKET_MINUTES * 60 * 1000).toISOString();

  const res = await fetch(USER_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${managementToken()}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
    },
    body: JSON.stringify({ name: TOKEN_NAME, scopes: ["content_management_manage"], expiresAt }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`create upload token -> ${res.status} ${await res.text()}`);

  const created = (await res.json()) as { token?: string; sys?: { id?: string } };
  if (!created.token || !created.sys?.id) throw new Error("Contentful did not return an upload token");

  const payload = `${created.sys.id}.${Date.parse(expiresAt)}`;
  return {
    token: created.token,
    ticket: `${payload}.${sign(payload)}`,
    uploadUrl: `${UPLOAD_BASE}/uploads`,
    maxBytes: MAX_VIDEO_BYTES,
    types: VIDEO_TYPES,
  };
}

function tokenIdFrom(ticket: string) {
  const parts = ticket.split(".");
  if (parts.length !== 3) return null;
  const [id, expiry, signature] = parts;
  if (!/^[A-Za-z0-9]{1,64}$/.test(id) || !/^\d+$/.test(expiry)) return null;
  return sameText(signature, sign(`${id}.${expiry}`)) ? id : null;
}

export function isValidTicket(ticket: unknown): ticket is string {
  return typeof ticket === "string" && tokenIdFrom(ticket) !== null;
}

export async function revokeVideoTicket(ticket: string) {
  const id = tokenIdFrom(ticket);
  if (!id) return;

  const res = await fetch(`${USER_API}/${id}/revoked`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${managementToken()}` },
    cache: "no-store",
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`revoke upload token -> ${res.status} ${await res.text()}`);
  }
}
