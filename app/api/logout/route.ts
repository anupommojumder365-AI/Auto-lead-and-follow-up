import { cookies } from "next/headers";
import { cookieName, requireAuth } from "@/lib/auth";
import { json, failure } from "@/lib/n8n";
export async function POST(r: Request) {
  try {
    await requireAuth(r);
    (await cookies()).delete(cookieName);
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
