<script>
  import { onDestroy } from 'svelte';

  export let generatedText = '';

  // Inline confirmation on the button itself — no toasts.
  let copied = false;
  let copiedTimer;
  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(generatedText);
    } catch {
      return;
    }
    copied = true;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (copied = false), 1800);
  }
  onDestroy(() => clearTimeout(copiedTimer));
</script>

<div class="output-card">
  <div class="card-header">
    <span class="card-title">Generated Auto-Responder</span>
    <button class="copy-btn" on:click={copyToClipboard}>{copied ? 'Copied ✓' : '📋 Copy Auto-Reply'}</button>
  </div>
  <pre class="preview-box">{generatedText}</pre>
</div>

<style>
  .output-card {
    background: var(--card-surface);
    border: 2px dashed var(--border-soft-deep);
    border-radius: 12px;
    padding: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .card-title {
    font-weight: 700;
    font-size: 0.95rem;
  }

  .copy-btn {
    background: var(--blue, #00bfff);
    color: #fff;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 999px;
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
    transition: transform 0.15s ease;
  }

  .copy-btn:hover {
    transform: translateY(-2px);
  }

  .preview-box {
    margin: 0;
    white-space: pre-wrap;
    font-family: monospace;
    font-size: 0.85rem;
    line-height: 1.5;
    background: var(--bg);
    padding: 1rem;
    border-radius: 8px;
    color: var(--ink);
    border: 1px solid var(--border-soft-deep);
  }
</style>
