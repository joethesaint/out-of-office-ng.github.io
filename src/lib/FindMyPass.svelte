<script>
  import { normaliseReference, passLines, lookupPass, REFERENCE_HINT } from './findPass.js';

  // Same base as the drawer: the /pay/* server. Unset means the lookup says so.
  const API_BASE = (import.meta.env.VITE_PAY_API_BASE || '').replace(/\/$/, '');

  let value = '';
  let status = 'idle';
  let message = '';
  let pass = null;

  async function submit() {
    const reference = normaliseReference(value);
    pass = null;
    if (!reference) {
      status = 'error';
      message = REFERENCE_HINT;
      return;
    }
    status = 'checking';
    message = '';
    const out = await lookupPass(API_BASE, reference);
    if (out.pass) {
      pass = out.pass;
      status = 'pass';
    } else {
      status = 'error';
      message = out.error;
    }
  }
</script>

<section id="find-pass" class="find-pass" aria-labelledby="find-pass-title">
  <div class="find-inner">
    <p class="eyebrow">ALREADY PAID?</p>
    <h2 id="find-pass-title">Find my pass</h2>
    <p class="lede">Paste the payment reference from your Paystack receipt. It starts with <strong>OOO_</strong>.</p>

    <form class="find-form" on:submit|preventDefault={submit}>
      <label for="find-ref">Payment reference</label>
      <div class="find-row">
        <input id="find-ref" type="text" bind:value autocomplete="off" spellcheck="false" autocapitalize="off" />
        <button type="submit" disabled={status === 'checking'}>{status === 'checking' ? 'Checking…' : 'Find my pass'}</button>
      </div>
    </form>

    <p class="find-message" role="status" aria-live="polite">{message}</p>

    {#if pass}
      <dl class="find-pass-card">
        {#each passLines(pass) as line}
          <div><dt>{line.label}</dt><dd>{line.value}</dd></div>
        {/each}
      </dl>
    {/if}
  </div>
</section>

<style>
  .find-pass { padding: clamp(48px, 8vw, 96px) 16px; border-top: 1px solid var(--border-soft-deep); }
  .find-inner { max-width: 560px; margin: auto; }
  h2 { margin: 0 0 12px; font: 400 clamp(26px, 4vw, 34px)/1.2 var(--serif); color: var(--ink); }
  .lede { margin: 0 0 24px; color: var(--muted); line-height: 1.7; }
  .find-form label { display: block; margin-bottom: 8px; font-size: 14px; color: var(--ink); }
  .find-row { display: flex; gap: 10px; flex-wrap: wrap; }
  input { flex: 1 1 260px; min-width: 0; padding: 12px 14px; font: 15px var(--sans); color: var(--ink); background: var(--card-surface); border: 1px solid var(--border-soft-deep); border-radius: 4px; }
  button { padding: 12px 18px; font: 600 15px var(--sans); color: #fff; background: var(--deep); border: 0; border-radius: 4px; cursor: pointer; }
  button:disabled { opacity: 0.6; cursor: progress; }
  button:focus-visible, input:focus-visible { outline: 2px solid var(--deep); outline-offset: 2px; }
  .find-message { min-height: 1.5em; margin: 16px 0 0; color: var(--ink); line-height: 1.6; }
  .find-pass-card { margin: 20px 0 0; padding: 18px 20px; background: var(--card-surface); border: 1px solid var(--border-soft-deep); border-radius: 6px; }
  .find-pass-card div { display: flex; justify-content: space-between; gap: 16px; padding: 8px 0; border-top: 1px solid var(--border-soft-deep); }
  .find-pass-card div:first-child { border-top: 0; }
  dt { color: var(--muted); font-size: 14px; }
  dd { margin: 0; text-align: right; color: var(--ink); font-size: 14px; word-break: break-all; }
</style>
