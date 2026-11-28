import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';
export async function POST(r: Request) {
  try {
    await requireAuth(r);
    const body = await r.json();
    if (body.target !== 'main' || !['activate', 'deactivate'].includes(body.action)) throw new Error('Invalid control action.');
    await gateway('control', {action: body.action});
    const state = await gateway('snapshot');
    if (state.main.active !== (body.action === 'activate')) throw new Error('State not confirmed. Refresh before retrying.');
    return json({ok: true, active: state.main.active, message: state.main.active ? 'Automation enabled.' : 'Automation paused.'});
  } catch (e) { return failure(e); }
}
