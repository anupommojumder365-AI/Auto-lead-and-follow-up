export async function gateway(path: 'snapshot' | 'settings' | 'control' | 'search' | 'approve-email' | 'compose-email' | 'pipeline' | 'suppression' | 'crm-activity', body?: unknown) {
  const base = process.env.N8N_BASE_URL;
  const secret = process.env.N8N_GATEWAY_SECRET;
  if (!base || !secret) throw new Error('Dashboard gateway is not configured.');
  const response = await fetch(`${base.replace(/\/$/, '')}/webhook/b2b-dashboard/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'x-dashboard-secret': secret, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store', signal: AbortSignal.timeout(25000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || result.error || (path === 'snapshot' && !result.main) || (path !== 'snapshot' && result.ok !== true))
    throw new Error('Gateway request failed. Refresh before retrying.');
  return result;
}
