const CONSENT_KEY = 'spicora_analytics_consent';
const PURCHASED_ORDERS_KEY = 'spicora_tracked_orders';

export type AnalyticsConsent = 'accepted' | 'declined' | null;

export function getAnalyticsConsent(): AnalyticsConsent {
  const val = localStorage.getItem(CONSENT_KEY);
  return val === 'accepted' || val === 'declined' ? val : null;
}

export function setAnalyticsConsent(value: 'accepted' | 'declined') {
  localStorage.setItem(CONSENT_KEY, value);
}

export function trackEvent(
  eventName:
    | 'page_view'
    | 'view_item'
    | 'search'
    | 'add_to_cart'
    | 'remove_from_cart'
    | 'begin_checkout'
    | 'add_payment_info'
    | 'purchase'
    | 'add_to_wishlist',
  params: Record<string, unknown> = {}
) {
  if (getAnalyticsConsent() !== 'accepted') return;

  // Duplicate purchase guard
  if (eventName === 'purchase' && typeof params.transaction_id === 'string') {
    const tracked: string[] = JSON.parse(localStorage.getItem(PURCHASED_ORDERS_KEY) || '[]');
    if (tracked.includes(params.transaction_id)) return;
    tracked.push(params.transaction_id);
    localStorage.setItem(PURCHASED_ORDERS_KEY, JSON.stringify(tracked.slice(-50)));
  }

  const w = window as unknown as { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    w.gtag('event', eventName, params);
  }
  if (typeof w.fbq === 'function') {
    w.fbq('trackCustom', eventName, params);
  }
}
