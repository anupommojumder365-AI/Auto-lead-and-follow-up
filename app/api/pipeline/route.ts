import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const b = await request.json();
    const stage = String(b.stage || ''), note = String(b.note || '').trim();
    if (!['lead','prospect'].includes(b.kind) || typeof b.key !== 'string' || !b.key || b.key.length > 300 || !['New','Contacted','Interested','Meeting booked','Won','Lost'].includes(stage) || note.length > 1000 || (b.follow_up_at && isNaN(Date.parse(b.follow_up_at)))) throw new Error('Invalid pipeline details.');
    const snapshot = await gateway('snapshot');
    const exists = b.kind === 'lead' ? snapshot.leads?.some((x: any) => x.lead_id === b.key) : snapshot.prospects?.some((x: any) => x.prospect_key === b.key);
    if (!exists) throw new Error('Contact not found. Refresh and try again.');
    return json(await gateway('pipeline', {record_kind:b.kind,record_key:b.key,stage,note,follow_up_at:b.follow_up_at || null}));
  } catch (e) { return failure(e); }
}
