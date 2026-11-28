import { requireAuth } from "@/lib/auth";
import { api, workflow, workflowIds, json, failure, records } from "@/lib/n8n";
export const maxDuration = 60;
export async function GET() {
  try {
    await requireAuth();
    const [main, errors, mainRuns, errorRuns] = await Promise.all([
      workflow(workflowIds.main),
      workflow(workflowIds.errors),
      api(`/executions?workflowId=${workflowIds.main}&limit=30`),
      api(`/executions?workflowId=${workflowIds.errors}&limit=30`),
    ]);
    const runs = [...(mainRuns.data || []), ...(errorRuns.data || [])].sort(
      (a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt),
    );
    const details = await Promise.all(
      runs.slice(0, 20).map(async (r) => {
        try {
          return await api(`/executions/${r.id}?includeData=true`);
        } catch {
          return null;
        }
      }),
    );
    const leads = details.filter(Boolean).flatMap((e) =>
      records(e, "Parse AI Response & Merge Lead Payload").map((l: any) => ({
        ...l,
        executionId: e.id,
        executionStatus: e.status,
      })),
    );
    const incidents = details
      .filter(Boolean)
      .flatMap((e) =>
        [
          ...records(e, "Format Error Details"),
          ...records(e, "Format Global Error"),
        ].map((i: any) => ({
          ...i,
          handlerExecutionId: e.id,
          handlerWorkflowId: e.workflowId,
        })),
      );
    const node = (name: string) => main.nodes.find((n) => n.name === name);
    return json({
      links: {
        n8nBase: process.env.N8N_BASE_URL,
        mainWorkflowId: process.env.N8N_MAIN_WORKFLOW_ID,
        leadAuditSheet: process.env.LEAD_AUDIT_SHEET_URL,
        errorAuditSheet: process.env.ERROR_AUDIT_SHEET_URL,
      },
      updatedAt: new Date().toISOString(),
      main: {
        id: main.id,
        name: main.name,
        active: main.active,
        updatedAt: main.updatedAt,
        nodeCount: main.nodes.length,
      },
      errors: { id: errors.id, active: errors.active },
      runs,
      leads,
      incidents,
      limited: true,
      warnings: details.some((detail) => detail === null)
        ? [
            "Some execution details could not be loaded. Lead and incident totals are incomplete.",
          ]
        : [],
      settings: {
        email: node("Send Instant Sales Alert")?.parameters.sendTo || "",
        slackChannel:
          node("Post Interactive Slack Notification")?.parameters.channelId
            ?.value || "",
        bookingUrl:
          String(
            node("Generate Dynamic Calendly Link")?.parameters.jsCode || "",
          ).match(
            /const\s+(?:configuredUrl|base)\s*=\s*['"](https:\/\/calendly\.com\/[^'"\s]+)['"]/,
          )?.[1] || "",
        globalEmail:
          errors.nodes.find((n) => n.name === "Email Global Error")?.parameters
            .sendTo || "",
        globalSlackChannel:
          errors.nodes.find((n) => n.name === "Slack Global Error")?.parameters
            .channelId?.value || "",
        reportHour:
          node("Daily Report Schedule")?.parameters.rule?.interval?.[0]
            ?.triggerAtHour ?? 18,
        alerts: {
          email: !errors.nodes.find((n) => n.name === "Email Global Error")
            ?.disabled,
          slack: !errors.nodes.find((n) => n.name === "Slack Global Error")
            ?.disabled,
          sheet: !errors.nodes.find((n) => n.name === "Log Global Error")
            ?.disabled,
        },
      },
    });
  } catch (e) {
    return failure(e);
  }
}
