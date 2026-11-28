import { cookies } from "next/headers";
import { cookieName, equal, session, requireSameOrigin } from "@/lib/auth";
import { json, failure } from "@/lib/n8n";
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const { password } = await request.json();
    if (
      !process.env.DASHBOARD_PASSWORD ||
      process.env.DASHBOARD_PASSWORD.length < 16
    )
      throw new Error(
        "Set a strong DASHBOARD_PASSWORD of at least 16 characters in the server environment.",
      );
    if (
      typeof password !== "string" ||
      !equal(password, process.env.DASHBOARD_PASSWORD)
    ) {
      await new Promise((r) => setTimeout(r, 700));
      return json({ error: "Incorrect password." }, 401);
    }
    (await cookies()).set(cookieName, session(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 28800,
    });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
