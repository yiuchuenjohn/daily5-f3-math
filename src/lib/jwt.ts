import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "daily5_session";

export type UserRole = "STUDENT" | "TEACHER";

export interface SessionPayload {
  userId: string;
  role: UserRole;
  name: string;
  className?: string | null;
  classNo?: string | null;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configure JWT_SECRET with at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      (payload.role !== "STUDENT" && payload.role !== "TEACHER")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      role: payload.role,
      name: typeof payload.name === "string" ? payload.name : "",
      className: typeof payload.className === "string" ? payload.className : null,
      classNo: typeof payload.classNo === "string" ? payload.classNo : null,
    };
  } catch {
    return null;
  }
}
