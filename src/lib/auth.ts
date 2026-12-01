import crypto from "crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { User } from "./types";

const COOKIE_NAME = "tvlab_session";
const SECRET = process.env.SESSION_SECRET || "tvlab_dieuphoimau_secret_2026";

function sign(payload: string): string {
  const hmac = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${hmac}`;
}

function verify(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx < 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  if (sig !== expected) return null;
  return payload;
}

export async function setSessionCookie(userId: number) {
  const cookieStore = await cookies();
  const token = sign(String(userId));
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const userIdStr = verify(raw);
  if (!userIdStr) return null;
  const db = getDb();
  const user = db
    .prepare("SELECT id, email, name, role, organization_name, phone FROM users WHERE id = ?")
    .get(Number(userIdStr)) as User | undefined;
  return user || null;
}
