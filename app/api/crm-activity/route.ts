import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const b = await request.json();
    if (!['lead','prospect'].includes(b.kind) || typeof b.key !== 'string' || !b.key || b.key.length > 500) throw new Error('Invalid record.');
    const snapshot = await gateway('snapshot');
    const record = b.kind === 'lead' ? snapshot.leads?.find((x:any)=>x.lead_id===b.key) : snapshot.prospects?.find((x:any)=>x.prospect_key===b.key);
    if (!record) throw new Error('Record not found; refresh the dashboard.');
    let value = '';
    if (b.kind === 'lead') value = String(record.email||'').trim().toLowerCase();
    else { try { const u=new URL(record.website); if (!['http:','https:'].includes(u.protocol)) throw new Error(); value=u.hostname.toLowerCase().replace(/^www\./,''); } catch { throw new Error('This prospect has no usable website domain for a CRM match.'); } }
    if (!value) throw new Error('No email or domain is available for a CRM match.');
    return json(await gateway('crm-activity',{kind:b.kind,value}));
  } catch(e) { return failure(e); }
}
