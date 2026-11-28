import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';

export async function POST(request: Request) {
  try {
    await requireAuth(request);
    const body = await request.json();
    const industry = typeof body.industry === 'string' ? body.industry.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const limit = Number(body.limit);
    if (!industry || industry.length > 80 || !location || location.length > 100 || !Number.isInteger(limit) || limit < 1 || limit > 20)
      throw new Error('Enter an industry, location, and a limit between 1 and 20.');
    const snapshot = await gateway('snapshot');
    if (!snapshot.main.active) throw new Error('Automation is paused. Enable it before searching.');
    const result = await gateway('search', { industry, location, limit });
    return json({ ok: true, searchId: result.search_id, message: 'Search started. Results appear in Prospects when the run finishes; refresh in a minute.' });
  } catch (e) { return failure(e); }
}
