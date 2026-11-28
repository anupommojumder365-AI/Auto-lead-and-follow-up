import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
export const cookieName = "lead_desk_session";
export function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function sign(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("Set SESSION_SECRET to at least 32 random characters.");
  return createHmac("sha256", secret).update(value).digest("hex");
}
export function session() {
  const expires = String(Date.now() + 8 * 60 * 60 * 1000);
  return `${expires}.${sign(expires)}`;
}
export async function authenticated() {
  try {
    const token = (await cookies()).get(cookieName)?.value || "";
    const [expires, signature] = token.split(".");
    return (
      Number(expires) > Date.now() && equal(signature || "", sign(expires))
    );
  } catch {
    return false;
  }
}
export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host)
    throw new Error("Request origin rejected.");
}
export async function requireAuth(request?: Request) {
  if (!(await authenticated())) throw new Error("Sign in required.");
  if (request) requireSameOrigin(request);
}
