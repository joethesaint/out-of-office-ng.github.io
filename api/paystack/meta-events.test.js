import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { sendPurchase, purchaseEvent } from './meta-events.js';

const order = {
  email: '  Buyer@Example.com ',
  name: 'Ada Buyer',
  tierName: 'Standard Ticket',
  amountKobo: 1500000,
  currency: 'NGN',
  utm: { utm_source: 'instagram', utm_campaign: 'games-day' }
};
const sha = (s) => createHash('sha256').update(s).digest('hex');

function recordingFetch(status = 200) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: status < 400, status };
  };
  return { calls, fetchImpl };
}

test('ad events are off without both secrets: nothing is sent', async () => {
  const { calls, fetchImpl } = recordingFetch();
  assert.deepEqual(await sendPurchase({ order, reference: 'r1', pixelId: '', token: 'x', fetchImpl }), { sent: false, reason: 'not_configured' });
  assert.deepEqual(await sendPurchase({ order, reference: 'r1', pixelId: '1', token: '', fetchImpl }), { sent: false, reason: 'not_configured' });
  assert.equal(calls.length, 0);
});

test('a purchase is sent once, with a hashed email and the order amount, never the raw email or name', async () => {
  const { calls, fetchImpl } = recordingFetch();
  const out = await sendPurchase({ order, reference: 'ref-42', pixelId: '999', token: 'SECRET-TOKEN', fetchImpl, eventTime: 1_700_000_000_000 });
  assert.deepEqual(out, { sent: true });
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /^https:\/\/graph\.facebook\.com\/v19\.0\/999\/events\?access_token=SECRET-TOKEN$/);
  const body = JSON.parse(calls[0].init.body);
  const ev = body.data[0];
  assert.equal(ev.event_name, 'Purchase');
  assert.equal(ev.event_id, 'purchase_ref-42');
  assert.equal(ev.action_source, 'website');
  assert.deepEqual(ev.user_data.em, [sha('buyer@example.com')]);
  assert.equal(ev.custom_data.value, 15000);
  assert.equal(ev.custom_data.currency, 'NGN');
  assert.equal(ev.custom_data.content_name, 'Standard Ticket');
  assert.deepEqual(ev.custom_data.campaign_tags, { utm_source: 'instagram', utm_campaign: 'games-day' });
  const text = JSON.stringify(body);
  assert.ok(!text.includes('Buyer@Example.com') && !text.includes('buyer@example.com'), 'raw email must not be sent');
  assert.ok(!text.includes('Ada Buyer'), 'buyer name must not be sent');
});

test('a Meta error or a network failure is reported, never thrown', async () => {
  const bad = recordingFetch(400);
  assert.deepEqual(await sendPurchase({ order, reference: 'r', pixelId: '1', token: 't', fetchImpl: bad.fetchImpl }), { sent: false, reason: 'meta_http_400' });
  const broken = async () => { throw new Error('offline'); };
  assert.deepEqual(await sendPurchase({ order, reference: 'r', pixelId: '1', token: 't', fetchImpl: broken }), { sent: false, reason: 'network_error' });
});

test('no campaign tags: the event still goes, without campaign_tags', async () => {
  const ev = await purchaseEvent({ order: { ...order, utm: {} }, reference: 'r', eventTime: 0 });
  assert.equal('campaign_tags' in ev.custom_data, false);
});
