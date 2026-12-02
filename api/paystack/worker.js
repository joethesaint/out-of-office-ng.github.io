// Cloudflare Worker entry (the default wrapper around handle()).
// Bindings: ORDERS (KV namespace, the order store) and the secret PAYSTACK_SECRET_KEY.
// See wrangler.toml and the "Go live" section in api/paystack/README.md.
import { handle } from './handler.js';

// Cloudflare KV: values are strings, so store JSON. KV is not atomic: two
// verifies at the same instant could both issue. Acceptable at this volume;
// revisit (Durable Object or D1) if sales get busy.
function kvStore(kv) {
  return {
    async get(key) {
      const raw = await kv.get(key);
      return raw === null ? null : JSON.parse(raw);
    },
    async put(key, value) {
      await kv.put(key, JSON.stringify(value));
    }
  };
}

export default {
  fetch(request, env) {
    const store = env.ORDERS ? kvStore(env.ORDERS) : undefined;
    return handle(request, { ...env, ORDERS: store });
  }
};
