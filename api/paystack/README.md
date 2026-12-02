# Paystack server (`/pay/*`)

The site is static (GitHub Pages). Money and passes go through this small server, which holds the **secret** key. The browser only ever sees the public key and the answers from `/pay/*`.

| Route | What it does |
|---|---|
| `POST /pay/init` | Takes `{tierId, name, email}`. Looks up the price in `tiers.js`, calls Paystack `initialize`, saves a pending order, returns `authorization_url`. Refuses (409) while a tier amount is `null` (TBA). |
| `GET /pay/verify?reference=` | Calls Paystack `verify`. Issues the pass only when status is `success` and amount and currency match the order and the tier. A replayed reference returns the same pass. |
| `POST /pay/webhook` | Paystack server-to-server. Checks `x-paystack-signature` (HMAC-SHA512 of the raw body with the secret key), then handles `charge.success` through the same path as `/pay/verify`. Idempotent. |

Files: `handler.js` (routes, host-agnostic `handle(request, env, deps)`), `worker.js` (Cloudflare entry), `orders.js` (the money logic), `tiers.js` (prices, all TBA), `paystack-api.js`, `signature.js`, `store.js`, `paystack.test.js` (mocked; no network, no keys).

## Test

```
node --test api/paystack/paystack.test.js
```

## Go live (J03)

The code is ready. Going live is only keys, the webhook URL, the prices and the sales switch.

1. **Create the order store (once):** `npx wrangler kv namespace create ORDERS`. Paste the printed `id` into `wrangler.toml` in place of `REPLACE_WITH_KV_NAMESPACE_ID`.
2. **Set the live secret key on the server:** `npx wrangler secret put PAYSTACK_SECRET_KEY`, then paste the **live** secret key (`sk_live_…`). Never commit it.
3. **Deploy the Worker:** `npx wrangler deploy`. Note its URL, e.g. `https://ooo-pay.<account>.workers.dev`. (Deploying is an outward action: do it only on J03's word.)
4. **Set the site's public key:** in the GitHub repo secret `VITE_PAYSTACK_PUBLIC_KEY`, paste the **live** public key (`pk_live_…`). Set the repo variable/secret `VITE_PAY_API_BASE` to the Worker URL from step 3, then redeploy the site.
5. **Set the webhook URL in the Paystack dashboard** (Settings → API & Webhooks): `https://ooo-pay.<account>.workers.dev/pay/webhook`.
6. **Set the origin and callback in `wrangler.toml`:** `ALLOWED_ORIGIN` = the live site origin; `PAYSTACK_CALLBACK_URL` = the live site URL. Redeploy the Worker.
7. **Set the prices:** in `api/paystack/tiers.js`, replace `amountKobo: null` with the confirmed amount (kobo: ₦1 = 100) and the confirmed tier name. Nothing else; no 0x03 values.
8. **Flip the sales switch:** in `src/lib/sales.js`, set `SALES_MODE = 'open'` (only on J03's word). Rebuild and redeploy the site.

Before step 8, run a real test payment with a **test** key set in the same steps (`sk_test_…` / `pk_test_…`), check the pass appears, then switch to live keys.

## Open decisions (TODO)

- Host and account for the Worker, and the live site origin.
- Order store: KV is chosen (see `worker.js`). It is not atomic; a Durable Object or D1 is the fix if sales get busy.
- Pass email: proposed, not wired. A provider (e.g. Resend or Mailgun) would send the pass after verify.
- Tier names, prices, inclusions, refund and transfer policy: owner decisions.
- Check-in method at the door.
