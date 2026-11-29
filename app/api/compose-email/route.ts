import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const b = await request.json();
    const recipient = typeof b.recipient === 'string' ? b.recipient.trim() : '';
    const subject = typeof b.subject === 'string' ? b.subject.trim() : '';
    const body = typeof b.body === 'string' ? b.body.trim() : '';
    if (!['lead', 'prospect'].includes(b.kind) || typeof b.key !== 'string' || !b.key || b.key.length > 300 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(recipient) || recipient.length > 254 || !subject || subject.length > 200 || /[\r\n]/.test(subject) || !body || body.length > 5000) throw new Error('Check the recipient, subject and message.');
    const snapshot = await gateway('snapshot');
    const source = b.kind === 'lead' ? snapshot.leads?.find((x: any) => x.lead_id === b.key) : snapshot.prospects?.find((x: any) => x.prospect_key === b.key);
    if (!source) throw new Error('Contact not found. Refresh and select again.');
    const business_name = String(source.business_name || source.company_name || source.full_name || '').slice(0, 160);
    return json(await gateway('compose-email', {source_key:b.key, recipient, subject, body, business_name}));
  } catch (e) { return failure(e); }
}
