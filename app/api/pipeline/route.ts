import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const b = await request.json();
    const stage = String(b.stage || ''), note = String(b.note || '').trim();
    if (!['lead','prospect'].includes(b.kind) || typeof b.key !== 'string' || !b.key || b.key.length > 500 || !['New','Contacted','Interested','Meeting booked','Won','Lost'].includes(stage) || note.length > 1000 || (b.follow_up_at && isNaN(Date.parse(b.follow_up_at)))) throw new Error('Invalid pipeline details.');
    const snapshot = await gateway('snapshot');
    const record = b.kind === 'lead' ? snapshot.leads?.find((x: any) => x.lead_id === b.key) : snapshot.prospects?.find((x: any) => x.prospect_key === b.key);
    if (!record) throw new Error('Contact not found. Refresh and try again.');
    let identifier = '';
    if (b.kind === 'lead') identifier = String(record.email||'').trim().toLowerCase();
    else { try { const url = new URL(record.website); if (!['http:','https:'].includes(url.protocol)) throw new Error(); identifier = url.hostname.toLowerCase().replace(/^www\./,''); } catch { throw new Error('A website domain is required to match this prospect in HubSpot.'); } }
    if (!identifier) throw new Error('An email or website domain is required to match this record in HubSpot.');
    try { return json(await gateway('pipeline', {record_kind:b.kind,record_key:b.key,identifier,stage,note,follow_up_at:b.follow_up_at || null})); }
    catch { throw new Error('HubSpot stage or dashboard activity could not be confirmed. Refresh and check both before retrying.'); }
  } catch (e) { return failure(e); }
}
