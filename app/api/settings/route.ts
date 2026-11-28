import { requireAuth } from '@/lib/auth';
import { gateway } from '@/lib/gateway';
import { json, failure } from '@/lib/n8n';
export const maxDuration = 60;
export async function POST(r: Request) {
  try {
    await requireAuth(r);
    const b = await r.json();
    if (b.scope === 'main') {
      if (!/^\S+@\S+\.\S+$/.test(b.email) || !/^C[A-Z0-9]+$/.test(b.slackChannel) || !Number.isInteger(b.reportHour) || b.reportHour < 0 || b.reportHour > 23) throw new Error('Check email, Slack channel and report hour.');
      const url = new URL(b.bookingUrl);
      if (url.protocol !== 'https:' || url.hostname !== 'calendly.com') throw new Error('Use an HTTPS calendly.com URL.');
      return json(await gateway('settings', {scope:'main', email:b.email, slackChannel:b.slackChannel, bookingUrl:url.toString(), reportHour:b.reportHour}));
    }
    if (b.scope === 'alerts') {
      if (!/^\S+@\S+\.\S+$/.test(b.globalEmail) || !/^C[A-Z0-9]+$/.test(b.globalSlackChannel) || !b.alerts || ['email','slack','sheet'].some(k => typeof b.alerts[k] !== 'boolean')) throw new Error('Check global alert settings.');
      return json(await gateway('settings', {scope:'alerts',globalEmail:b.globalEmail,globalSlackChannel:b.globalSlackChannel,alerts:b.alerts}));
    }
    throw new Error('Invalid settings scope.');
  } catch (e) { return failure(e); }
}
