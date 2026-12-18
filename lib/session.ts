import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

const sessionCookieName = "hotel_session";
const adminSessionCookieName = "hotel_admin_session";
const sessionDurationSeconds = 7 * 24 * 60 * 60;
const sessionIssuer = "hotel-booking-app";
export type StaffRole = "admin" | "manager" | "petugas";
type SessionRole = "customer" | StaffRole;

function isStaffRole(value: unknown): value is StaffRole {
  return value === "admin" || value === "manager" || value === "petugas";
}

function isSessionRole(value: unknown): value is SessionRole {
  return (
    value === "customer" ||
    isStaffRole(value)
  );
}

function getSessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  const encodedSecret = new TextEncoder().encode(secret ?? "");

  if (encodedSecret.byteLength < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 bytes.");
  }

  return encodedSecret;
}

async function createRoleSession(
  userId: number,
  role: SessionRole,
  cookieName: string
): Promise<void> {
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new Error("A valid user ID is required to create a session.");
  }

  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuer(sessionIssuer)
    .setAudience(sessionIssuer)
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(getSessionSecret());

  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionDurationSeconds,
  });
}

export async function createCustomerSession(userId: number): Promise<void> {
  await createRoleSession(userId, "customer", sessionCookieName);
}

export async function createStaffSession(
  userId: number,
  role: StaffRole
): Promise<void> {
  await createRoleSession(userId, role, adminSessionCookieName);
}

async function clearSession(cookieName: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export async function clearCustomerSession(): Promise<void> {
  await clearSession(sessionCookieName);
}

export async function clearAdminSession(): Promise<void> {
  await clearSession(adminSessionCookieName);
}

async function getCurrentUserForRoles(
  cookieName: string,
  roles: SessionRole[]
) {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) {
    return null;
  }

  const secret = getSessionSecret();
  let userId: number;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer: sessionIssuer,
      audience: sessionIssuer,
    });

    if (!isSessionRole(payload.role) || !roles.includes(payload.role) || !payload.sub) {
      return null;
    }

    userId = Number(payload.sub);
  } catch {
    return null;
  }

  if (!Number.isSafeInteger(userId) || userId < 1) {
    return null;
  }

  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      full_name: true,
      username: true,
      email: true,
      role: true,
      status: true,
    },
  });

  if (
    !user ||
    !isSessionRole(user.role) ||
    !roles.includes(user.role) ||
    user.status !== "active"
  ) {
    return null;
  }

  return user;
}

export async function getCurrentCustomer() {
  return getCurrentUserForRoles(sessionCookieName, ["customer"]);
}

export async function getCurrentStaff() {
  const user = await getCurrentUserForRoles(adminSessionCookieName, [
    "admin",
    "manager",
    "petugas",
  ]);
  if (!user || !isStaffRole(user.role)) {
    return null;
  }

  return { ...user, role: user.role };
}
