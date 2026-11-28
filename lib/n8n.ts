function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in the server environment.`);
  return value;
}
export const workflowIds = {
  get main() {
    return required("N8N_MAIN_WORKFLOW_ID");
  },
  get errors() {
    return required("N8N_ERROR_WORKFLOW_ID");
  },
};
export type Node = {
  name: string;
  type: string;
  parameters: Record<string, any>;
  disabled?: boolean;
  [key: string]: any;
};
export type Workflow = {
  id: string;
  name: string;
  active: boolean;
  updatedAt: string;
  nodes: Node[];
  connections: Record<string, any>;
  settings: Record<string, any>;
};
export function baseUrl() {
  return required("N8N_BASE_URL").replace(/\/$/, "");
}
export async function api(path: string, method = "GET", body?: unknown) {
  const key = process.env.N8N_API_KEY;
  if (!key)
    throw new Error(
      "Connect n8n by setting N8N_API_KEY in the server environment.",
    );
  const response = await fetch(`${baseUrl()}/api/v1${path}`, {
    method,
    headers: { "X-N8N-API-KEY": key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });
  const text = await response.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    result = { message: text.slice(0, 200) };
  }
  if (!response.ok)
    throw new Error(
      `n8n ${response.status}: ${result.message || "Request failed"}`,
    );
  return result;
}
export async function workflow(id: string): Promise<Workflow> {
  return api(`/workflows/${id}`);
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed";
  return json({ error: message }, message === "Sign in required." ? 401 : 400);
}
export function records(execution: any, node: string) {
  return (
    execution.data?.resultData?.runData?.[node]?.flatMap(
      (run: any) => run.data?.main?.[0]?.map((item: any) => item.json) || [],
    ) || []
  );
}
