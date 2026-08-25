import { env } from '../config/env.js';

export type Channel = 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';

export interface DeliveryResult {
  status: 'SENT' | 'FAILED' | 'SKIPPED';
  detail: string;
}

function devFallback(channel: Channel, recipient: string): DeliveryResult {
  console.log(`[notifications:${channel}] (dev-mode) -> ${recipient}`);
  return { status: 'SENT', detail: 'dev-mode (no provider configured)' };
}

export async function sendEmail(to: string, subject: string, body: string): Promise<DeliveryResult> {
  if (!env.SMTP_HOST || !env.SMTP_USER) return devFallback('EMAIL', to);

  try {
    const auth = Buffer.from(`${env.SMTP_USER}:${env.SMTP_PASSWORD}`).toString('base64');
    const res = await fetch(`https://api.smtp2go.com/v3/email/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${auth}` },
      body: JSON.stringify({
        api_key: env.SMTP_PASSWORD,
        to: [to],
        sender: env.SMTP_FROM ?? env.SMTP_USER,
        subject,
        text_body: body,
      }),
    });
    if (!res.ok) return { status: 'FAILED', detail: `SMTP API ${res.status}` };
    return { status: 'SENT', detail: `email sent to ${to}` };
  } catch (err: any) {
    return { status: 'FAILED', detail: err?.message ?? 'email error' };
  }
}

export async function sendSms(to: string, message: string): Promise<DeliveryResult> {
  if (!env.SMS_API_KEY) return devFallback('SMS', to);

  try {
    const params = new URLSearchParams({
      api_key: env.SMS_API_KEY,
      username: env.SMS_USERNAME ?? '',
      to,
      message,
      from: env.SMS_SENDER_ID ?? 'TeaLink',
    });
    const res = await fetch('https://api.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'apiKey': env.SMS_API_KEY,
      },
      body: params.toString(),
    });
    if (!res.ok) return { status: 'FAILED', detail: `SMS API ${res.status}` };
    return { status: 'SENT', detail: `SMS sent to ${to}` };
  } catch (err: any) {
    return { status: 'FAILED', detail: err?.message ?? 'SMS error' };
  }
}

export async function sendPush(_userId: string, title: string, body: string): Promise<DeliveryResult> {
  // Web Push requires per-device subscriptions (VAPID keys + stored endpoints).
  // Placeholder until push subscription management is added.
  console.log(`[notifications:PUSH] (not-configured) "${title}": ${body}`);
  return { status: 'SKIPPED', detail: 'push subscriptions not configured' };
}

export function isQuietHours(prefs: { quietStartHour: number | null; quietEndHour: number | null }): boolean {
  if (prefs.quietStartHour == null || prefs.quietEndHour == null) return false;
  const h = new Date().getHours();
  if (prefs.quietStartHour <= prefs.quietEndHour) {
    return h >= prefs.quietStartHour && h < prefs.quietEndHour;
  }
  return h >= prefs.quietStartHour || h < prefs.quietEndHour;
}
