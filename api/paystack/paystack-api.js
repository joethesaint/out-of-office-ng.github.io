// Thin wrapper over Paystack's REST API. The secret key is sent only from here,
// and never to the browser. fetchImpl is injected so tests never touch the network.
const BASE_URL = 'https://api.paystack.co';

export function createPaystackApi({ secretKey, fetchImpl = globalThis.fetch }) {
  async function call(method, path, body) {
    const res = await fetchImpl(BASE_URL + path, {
      method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const json = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, json };
  }

  return {
    initialize: (payload) => call('POST', '/transaction/initialize', payload),
    verify: (reference) => call('GET', `/transaction/verify/${encodeURIComponent(reference)}`)
  };
}
