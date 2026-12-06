import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { authSecret } from "./env";
import { sentuhAktif } from "./session-tracking";

const COOKIE_NAME = "sehut_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

function getSecretKey() {
  return new TextEncoder().encode(authSecret());
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Hash palsu untuk menyamakan waktu response saat username tidak ditemukan
// (melawan user enumeration berbasis timing).
export const DUMMY_PASSWORD_HASH =
  "$2b$12$W2MNsAE03bfI8mNhlqXs6O2.SbFo2TjsgURWjRcTgU3dD6CXCcyfW";

interface SessionPayload {
  userId: string;
  username: string;
  v: number;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      typeof payload.username === "string" &&
      typeof payload.v === "number"
    ) {
      return {
        userId: payload.userId,
        username: payload.username,
        v: payload.v,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

// Di-cache per request agar layout & page tidak query user dua kali.
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      sessionVersion: true,
      profile: true,
    },
  });
  if (!user || user.sessionVersion !== session.v) return null;
  sentuhAktif(user.id);
  return user;
});
