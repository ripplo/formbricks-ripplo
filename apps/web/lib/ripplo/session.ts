import "server-only";
import { type Session } from "@ripplo/testing/engine";
import { parse as parseSetCookie } from "set-cookie-parser";
import { WEBAPP_URL } from "@/lib/constants";
import { auth } from "@/modules/auth/lib/auth";

export const RIPPLO_ACTOR_PASSWORD = "Ripplo-Actor-Passw0rd";

export const signInAs = async (email: string): Promise<Session> => {
  const response = await auth.api.signInEmail({
    asResponse: true,
    body: { email, password: RIPPLO_ACTOR_PASSWORD },
  });

  if (!response.ok) {
    throw new Error(`Ripplo sign-in failed for ${email}: ${response.status} ${await response.text()}`);
  }

  return { cookies: toSessionCookies(response.headers.getSetCookie()), origins: [] };
};

export const readSessionUserId = async (session: Session): Promise<string | null> => {
  const cookie = session.cookies.map(({ name, value }) => `${name}=${value}`).join("; ");
  const result = await auth.api.getSession({ headers: new Headers({ cookie }) });

  return result?.user.id ?? null;
};

const toSessionCookies = (setCookieHeaders: ReadonlyArray<string>): Session["cookies"] =>
  parseSetCookie([...setCookieHeaders]).map((cookie) => ({
    domain: new URL(WEBAPP_URL).hostname,
    expires: toExpirySeconds(cookie),
    httpOnly: cookie.httpOnly ?? false,
    name: cookie.name,
    path: cookie.path ?? "/",
    sameSite: toSameSite(cookie.sameSite),
    secure: cookie.secure ?? false,
    value: cookie.value,
  }));

const toExpirySeconds = ({ expires, maxAge }: { expires?: Date; maxAge?: number }): number => {
  if (maxAge !== undefined) return Math.floor(Date.now() / 1000) + maxAge;
  if (expires !== undefined) return Math.floor(expires.getTime() / 1000);
  return -1;
};

const toSameSite = (sameSite: string | undefined): Session["cookies"][number]["sameSite"] => {
  const normalized = sameSite?.toLowerCase();
  if (normalized === "strict") return "Strict";
  if (normalized === "none") return "None";
  return "Lax";
};
