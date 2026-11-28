import { requireAuth } from "@/lib/auth";
import { api, workflowIds, workflow, json, failure } from "@/lib/n8n";
export async function POST(r: Request) {
  try {
    await requireAuth(r);
    const body = await r.json();
    if (
      !["main", "errors"].includes(body.target) ||
      !["activate", "deactivate"].includes(body.action)
    )
      throw new Error("Invalid control action.");
    const id = workflowIds[body.target as keyof typeof workflowIds];
    const current = await workflow(id);
    const desired = body.action === "activate";
    if (current.active !== desired)
      await api(`/workflows/${id}/${body.action}`, "POST");
    const verified = await workflow(id);
    if (verified.active !== desired)
      throw new Error("State not confirmed. Refresh before trying again.");
    return json({ ok: true, active: verified.active });
  } catch (e) {
    return failure(e);
  }
}
