import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';
export const maxDuration = 60;
export async function GET() {
  try { await requireAuth(); return json(await gateway('snapshot')); }
  catch (e) { return failure(e); }
}
