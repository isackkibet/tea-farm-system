import { createHmac } from 'crypto';
import { env } from '../../config/env.js';
import { ApiError } from '../../lib/api-error.js';

const PAYSTACK_BASE = 'https://api.paystack.co';

function headers() {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw ApiError.serviceUnavailable(
      'Paystack is not configured. Set PAYSTACK_SECRET_KEY in the server environment.',
    );
  }
  return {
    Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
    'Content-Type': 'application/json',
  };
}

type PaystackResponse<T> = {
  status: boolean;
  message: string;
  data: T;
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${PAYSTACK_BASE}${path}`, {
    method,
    headers: headers(),
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await response.json()) as PaystackResponse<T>;
  if (!response.ok || !json.status) {
    throw new ApiError(response.status || 502, `Paystack error: ${json.message}`);
  }
  return json.data;
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!signature || !env.PAYSTACK_SECRET_KEY) return false;
  const expected = createHmac('sha512', env.PAYSTACK_SECRET_KEY).update(rawBody).digest('hex');
  return expected === signature;
}

export type ChargeResult = {
  reference: string;
  status: string;
  display_text: string | null;
};

export function chargeMpesa(input: {
  email: string;
  amountKes: number;
  phone: string;
  reference: string;
}) {
  return request<ChargeResult>('POST', '/charge', {
    email: input.email,
    amount: Math.round(input.amountKes * 100),
    currency: 'KES',
    reference: input.reference,
    mobile_money: { phone: input.phone, provider: 'mpesa' },
  });
}

export type VerifyResult = {
  reference: string;
  amount: number;
  currency: string;
  status: string;
  gateway_response: string;
};

export function verifyTransaction(reference: string) {
  return request<VerifyResult>('GET', `/transaction/verify/${encodeURIComponent(reference)}`);
}

export type TransferRecipientResult = {
  recipient_code: string;
  details: Record<string, unknown>;
};

export function createMobileMoneyRecipient(input: { name: string; phone: string }) {
  return request<TransferRecipientResult>('POST', '/transferrecipient', {
    type: 'mobile_money',
    name: input.name,
    account_number: input.phone,
    bank_code: 'MPESA',
    currency: 'KES',
  });
}

export type TransferResult = {
  reference: string;
  transfer_code: string;
  status: string;
};

export function initiateTransfer(input: {
  amountKes: number;
  recipientCode: string;
  reference: string;
  reason?: string;
}) {
  return request<TransferResult>('POST', '/transfer', {
    source: 'balance',
    amount: Math.round(input.amountKes * 100),
    recipient: input.recipientCode,
    reference: input.reference,
    reason: input.reason ?? 'TeaLink farmer payment',
    currency: 'KES',
  });
}
