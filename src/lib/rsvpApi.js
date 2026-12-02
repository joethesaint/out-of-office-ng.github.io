// Requests to the /pay/* server (api/paystack). No UI here: each call returns
// either a result or the message to show, so RsvpDrawer keeps its own state.
import { trackCheckoutStart } from './pixel.js';
export const CHECKOUT_DOWN = 'Checkout is unavailable. No pass was issued or payment taken.';
export const VERIFY_UNREACHABLE = 'We could not reach the pass service. Try again in a minute.';
export const VERIFY_FALLBACK =
  'We could not confirm this payment yet. Try again in a minute, or contact the organisers with your reference.';

export const VERIFY_MESSAGES = {
  payment_not_successful: 'This payment did not go through. No pass was issued.',
  amount_mismatch: 'The payment did not match the pass price, so no pass was issued. Contact the organisers with your reference.',
  unknown_reference: 'We have no record of this payment, so no pass was issued.'
};

// Asks the server to start a payment. The price is looked up there, never sent from here.
// Resolves to { url } (send the visitor to Paystack) or { error }.
export async function requestCheckout(apiBase, payload) {
  trackCheckoutStart(payload.tierId);
  try {
    const res = await fetch(`${apiBase}/pay/init`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.authorization_url) {
      return { error: res.status === 409 ? 'Tickets are not on sale yet.' : CHECKOUT_DOWN };
    }
    return { url: data.authorization_url };
  } catch {
    return { error: CHECKOUT_DOWN };
  }
}

// Only the server can say the money arrived. Resolves to { pass } when it says issued, else { error }.
export async function fetchPass(apiBase, reference) {
  try {
    const res = await fetch(`${apiBase}/pay/verify?reference=${encodeURIComponent(reference)}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.status === 'issued' && data.pass) return { pass: data.pass };
    return { error: VERIFY_MESSAGES[data.error] || VERIFY_FALLBACK };
  } catch {
    return { error: VERIFY_UNREACHABLE };
  }
}
