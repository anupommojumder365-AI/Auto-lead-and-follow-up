import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const b = await request.json();
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    const reason = typeof b.reason === 'string' ? b.reason.trim() : '';
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 254 || reason.length > 250 || typeof b.active !== 'boolean') throw new Error('Invalid suppression details.');
    return json(await gateway('suppression', {email,reason,active:b.active}));
  } catch (e) { return failure(e); }
}
