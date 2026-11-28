import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const b = await request.json();
    if (typeof b.draft_id !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(b.draft_id) || typeof b.recipient !== 'string' || b.recipient.length > 254 || typeof b.subject !== 'string' || b.subject.length > 300 || typeof b.body !== 'string' || b.body.length > 10000)
      throw new Error('Invalid approval request.');
    const snapshot = await gateway('snapshot');
    if (!snapshot.main.active) throw new Error('Automation is paused. Enable it before approving email.');
    const draft = snapshot.approvals?.find((x: any) => x.draft_id === b.draft_id && x.state === 'pending');
    if (!draft || draft.recipient !== b.recipient || draft.subject !== b.subject || draft.body !== b.body)
      throw new Error('Draft changed or was already approved. Refresh and review again.');
    try {
      return json(await gateway('approve-email', {draft_id:b.draft_id,recipient:b.recipient,subject:b.subject,body:b.body}));
    } catch {
      throw new Error('Send could not be confirmed. Refresh and check Gmail Sent before attempting anything again.');
    }
  } catch (e) { return failure(e); }
}
