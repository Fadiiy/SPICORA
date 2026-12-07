import crypto from 'node:crypto';
import { env } from '../config/env.js';

export interface PaymobConfigStatus {
  configured: boolean;
  sandbox: boolean;
  provider: 'PAYMOB';
  missingKeys: string[];
}

export function getPaymobStatus(): PaymobConfigStatus {
  const missingKeys: string[] = [];
  if (!env.PAYMOB_API_KEY) missingKeys.push('PAYMOB_API_KEY');
  if (!env.PAYMOB_INTEGRATION_ID) missingKeys.push('PAYMOB_INTEGRATION_ID');
  if (!env.PAYMOB_IFRAME_ID) missingKeys.push('PAYMOB_IFRAME_ID');
  if (!env.PAYMOB_HMAC_SECRET) missingKeys.push('PAYMOB_HMAC_SECRET');

  return {
    configured: missingKeys.length === 0,
    sandbox: env.PAYMOB_SANDBOX !== 'false',
    provider: 'PAYMOB',
    missingKeys,
  };
}

export async function initPaymobCheckout(params: {
  orderNumber: string;
  amountEgp: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  governorate: string;
  street: string;
}): Promise<{
  mode: 'LIVE' | 'PENDING_CONFIGURATION';
  iframeUrl: string | null;
  providerRef: string | null;
  message: string;
}> {
  const status = getPaymobStatus();
  if (!status.configured) {
    return {
      mode: 'PENDING_CONFIGURATION',
      iframeUrl: null,
      providerRef: null,
      message: `Paymob online payment is pending gateway credentials (${status.missingKeys.join(', ')}). Order saved as UNPAID/PENDING.`,
    };
  }

  const amountCents = Math.round(params.amountEgp * 100);
  const [firstName, ...rest] = params.customerName.trim().split(' ');
  const lastName = rest.join(' ') || 'Customer';

  // Step 1: Authentication Request
  const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: env.PAYMOB_API_KEY }),
  });
  if (!authRes.ok) {
    throw new Error(`Paymob auth failed with status ${authRes.status}`);
  }
  const authData = (await authRes.json()) as { token: string };

  // Step 2: Order Registration
  const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authData.token,
      delivery_needed: 'false',
      amount_cents: amountCents,
      currency: 'EGP',
      merchant_order_id: params.orderNumber,
      items: [],
    }),
  });
  if (!orderRes.ok) {
    throw new Error(`Paymob order registration failed with status ${orderRes.status}`);
  }
  const orderData = (await orderRes.json()) as { id: number };

  // Step 3: Payment Key Request
  const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authData.token,
      amount_cents: amountCents,
      expiration: 3600,
      order_id: orderData.id,
      billing_data: {
        apartment: 'NA',
        email: params.customerEmail,
        floor: 'NA',
        first_name: firstName || 'Customer',
        street: params.street || 'NA',
        building: 'NA',
        phone_number: params.customerPhone,
        shipping_method: 'PKG',
        postal_code: 'NA',
        city: params.city || 'Cairo',
        country: 'EG',
        last_name: lastName,
        state: params.governorate || 'Cairo',
      },
      currency: 'EGP',
      integration_id: Number(env.PAYMOB_INTEGRATION_ID),
    }),
  });
  if (!keyRes.ok) {
    throw new Error(`Paymob payment key failed with status ${keyRes.status}`);
  }
  const keyData = (await keyRes.json()) as { token: string };

  const iframeUrl = `https://accept.paymob.com/api/acceptance/iframes/${env.PAYMOB_IFRAME_ID}?payment_token=${keyData.token}`;
  return {
    mode: 'LIVE',
    iframeUrl,
    providerRef: String(orderData.id),
    message: 'Paymob payment session initialized',
  };
}

/**
 * Verifies Paymob transaction callback HMAC-SHA512 signature per Paymob documentation.
 */
export function verifyPaymobHmac(obj: Record<string, unknown>, receivedHmac: string): boolean {
  if (!env.PAYMOB_HMAC_SECRET || !receivedHmac) return false;

  const orderObj = (obj.order as Record<string, unknown>) || {};
  const sourceData = (obj.source_data as Record<string, unknown>) || {};

  const concatenated = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    orderObj.id,
    obj.owner,
    obj.pending,
    sourceData.pan,
    sourceData.sub_type,
    sourceData.type,
    obj.success,
  ]
    .map((v) => String(v ?? ''))
    .join('');

  const computed = crypto
    .createHmac('sha512', env.PAYMOB_HMAC_SECRET)
    .update(concatenated)
    .digest('hex');

  const computedBuf = Buffer.from(computed, 'utf8');
  const receivedBuf = Buffer.from(receivedHmac, 'utf8');
  if (computedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(computedBuf, receivedBuf);
}
