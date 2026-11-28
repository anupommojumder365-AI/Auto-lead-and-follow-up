import { requireAuth } from "@/lib/auth";
import { api, workflow, workflowIds, json, failure, Workflow } from "@/lib/n8n";
export const maxDuration = 60;
async function save(w: Workflow) {
  const keys = [
    "executionOrder",
    "timezone",
    "executionTimeout",
    "errorWorkflow",
    "saveDataErrorExecution",
    "saveDataSuccessExecution",
    "saveManualExecutions",
    "saveExecutionProgress",
    "callerPolicy",
    "callerIds",
  ];
  const settings = Object.fromEntries(
    Object.entries(w.settings).filter(([k]) => keys.includes(k)),
  );
  await api(`/workflows/${w.id}`, "PUT", {
    name: w.name,
    nodes: w.nodes,
    connections: w.connections,
    settings,
  });
}
export async function POST(r: Request) {
  try {
    await requireAuth(r);
    const b = await r.json();
    if (!["main", "alerts"].includes(b.scope))
      throw new Error("Invalid settings scope.");
    const target = b.scope === "alerts" ? workflowIds.errors : workflowIds.main;
    const w = await workflow(target);
    if (b.scope === "alerts") {
      if (
        !b.alerts ||
        ["email", "slack", "sheet"].some(
          (k) => typeof b.alerts[k] !== "boolean",
        )
      )
        throw new Error("Invalid alert settings.");
      if (
        !/^\S+@\S+\.\S+$/.test(b.globalEmail) ||
        !/^C[A-Z0-9]+$/.test(b.globalSlackChannel)
      )
        throw new Error("Check the global alert email and Slack channel ID.");
      for (const [key, name] of Object.entries({
        email: "Email Global Error",
        slack: "Slack Global Error",
        sheet: "Log Global Error",
      })) {
        const n = w.nodes.find((n) => n.name === name);
        if (!n)
          throw new Error(
            "Expected alert node is missing. Refresh the workflow.",
          );
        n.disabled = !b.alerts[key];
        if (key === "email") n.parameters.sendTo = b.globalEmail;
        if (key === "slack")
          n.parameters.channelId = {
            __rl: true,
            mode: "id",
            value: b.globalSlackChannel,
          };
      }
    } else {
      if (
        !/^\S+@\S+\.\S+$/.test(b.email) ||
        !/^C[A-Z0-9]+$/.test(b.slackChannel) ||
        !Number.isInteger(b.reportHour) ||
        b.reportHour < 0 ||
        b.reportHour > 23
      )
        throw new Error("Check email, Slack channel ID and report hour.");
      const url = new URL(b.bookingUrl);
      if (url.protocol !== "https:" || url.hostname !== "calendly.com")
        throw new Error("Use an HTTPS calendly.com URL.");
      for (const n of w.nodes) {
        if (
          [
            "Send Instant Sales Alert",
            "Send Emergency Tech Alert",
            "Send Daily Executive Summary",
          ].includes(n.name)
        )
          n.parameters.sendTo = b.email;
        if (n.name === "Post Interactive Slack Notification")
          n.parameters.channelId = {
            __rl: true,
            mode: "id",
            value: b.slackChannel,
          };
        if (n.name === "Daily Report Schedule")
          n.parameters.rule = {
            interval: [{ field: "days", triggerAtHour: b.reportHour }],
          };
        if (n.name === "Generate Dynamic Calendly Link") {
          n.parameters.jsCode = `const lead = $('Parse AI Response & Merge Lead Payload').first().json;\nconst base = ${JSON.stringify(url.toString())};\nreturn [{json:{...lead,booking_url:base+(base.includes('?')?'&':'?')+'name='+encodeURIComponent(lead.full_name)+'&email='+encodeURIComponent(lead.email),booking_status:'ready'}}];`;
        }
      }
    }
    const active = w.active;
    if (active) await api(`/workflows/${w.id}/deactivate`, "POST");
    try {
      await save(w);
      if (active) await api(`/workflows/${w.id}/activate`, "POST");
    } catch (e) {
      throw new Error(
        `Settings update needs attention. Workflow may be paused. Refresh its state. ${e instanceof Error ? e.message : ""}`,
      );
    }
    return json({
      ok: true,
      message: active ? "Saved and republished." : "Saved to draft.",
    });
  } catch (e) {
    return failure(e);
  }
}
