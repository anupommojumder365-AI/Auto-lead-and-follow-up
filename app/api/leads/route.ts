import { requireAuth } from "@/lib/auth";
import { baseUrl, json, failure } from "@/lib/n8n";
import { gateway } from "@/lib/gateway";
export async function POST(r: Request) {
  try {
    await requireAuth(r);
    const state = await gateway('snapshot');
    if (!state.main.active) throw new Error('Automation is paused. Enable it before submitting a lead.');
    const b = await r.json();
    if (
      typeof b.email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(b.email) ||
      typeof b.first_name !== "string" ||
      !b.first_name.trim()
    )
      throw new Error("First name and a valid email are required.");
    const allowed = [
      "first_name",
      "last_name",
      "email",
      "phone",
      "company_name",
      "company_website",
      "company_size",
      "job_title",
      "budget",
      "timeline",
      "service_needed",
      "notes",
    ];
    const payload = Object.fromEntries(
      allowed.map((k) => [k, String(b[k] || "").slice(0, 4000)]),
    );
    const result = await fetch(`${baseUrl()}/webhook/b2b-lead-intake`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
    if (!result.ok)
      throw new Error(
        `Lead intake returned ${result.status}. Check executions before submitting again.`,
      );
    return json({
      ok: true,
      message: "Lead accepted by webhook. Track processing in Executions.",
    });
  } catch (e) {
    return failure(e);
  }
}
