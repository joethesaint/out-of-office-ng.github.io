// Server-side Purchase event for Meta's Conversions API, sent only after /pay/verify says the pass is issued.
// Off unless the Worker has META_PIXEL_ID and META_CAPI_TOKEN (secrets, never in the repo). Never blocks the pass:
// a failed send is reported in the result and the buyer still gets the pass.
const GRAPH = 'https://graph.facebook.com/v19.0';

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Builds the event body. Email is hashed (SHA-256, lower-cased, trimmed) as Meta requires; the name is not sent.
export async function purchaseEvent({ order, reference, eventTime }) {
  return {
    event_name: 'Purchase',
    event_time: Math.floor((eventTime ?? Date.now()) / 1000),
    event_id: `purchase_${reference}`,
    action_source: 'website',
    user_data: { em: [await sha256Hex(String(order.email).trim().toLowerCase())] },
    custom_data: {
      currency: order.currency || 'NGN',
      value: order.amountKobo / 100,
      content_name: order.tierName,
      ...(order.utm && Object.keys(order.utm).length ? { campaign_tags: order.utm } : {})
    }
  };
}

// Returns { sent, reason }. Never throws: any failure is returned to the caller, which ignores it.
export async function sendPurchase({ order, reference, pixelId, token, fetchImpl = fetch, eventTime }) {
  if (!pixelId || !token) return { sent: false, reason: 'not_configured' };
  try {
    const event = await purchaseEvent({ order, reference, eventTime });
    const res = await fetchImpl(`${GRAPH}/${pixelId}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: [event] })
    });
    return res.ok ? { sent: true } : { sent: false, reason: `meta_http_${res.status}` };
  } catch {
    return { sent: false, reason: 'network_error' };
  }
}
