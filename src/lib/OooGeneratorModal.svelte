<script>
  import { fade, scale } from 'svelte/transition';
  import { cubicIn, cubicOut } from 'svelte/easing';
  import { dialogDuration } from './motion.js';
  import { dialogFocus } from './dialogFocus.js';
  import OooOutputCard from './OooOutputCard.svelte';
  import { TONE_LABELS, RETURN_OPTIONS, EMERGENCY_OPTIONS, generateMessage } from './oooMessages.js';

  export let isOpen = false;
  export let onClose = () => {};

  let toneLevel = 3;
  let returnTime = 'Next Monday';
  let emergencyContact = 'Talk to the ocean';

  $: generatedText = generateMessage(toneLevel, returnTime, emergencyContact);

</script>

<svelte:window on:keydown={(e) => isOpen && e.key === 'Escape' && onClose()} />

{#if isOpen}
  <div
    class="overlay"
    on:click={(e) => e.target === e.currentTarget && onClose()}
    role="presentation"
    transition:fade={{ duration: dialogDuration(180) }}
  >
    <div
      class="modal"
      use:dialogFocus
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      tabindex="-1"
      in:scale={{ start: 0.96, duration: dialogDuration(220), easing: cubicOut }}
      out:scale={{ start: 0.96, duration: dialogDuration(140), easing: cubicIn }}
    >
      <div class="modal-header">
        <div>
          <span class="badge">AUTO-RESPONDER</span>
          <h2 id="modal-title" class="modal-title">OOO Email Generator</h2>
        </div>
        <button class="close-btn" on:click={onClose} aria-label="Close dialog">&times;</button>
      </div>

      <div class="modal-body">
        <div class="control-section">
          <div class="field">
            <div class="field-label">
              <span id="tone-label">Passive-Aggressive Tone</span>
              <span class="tone-badge">{TONE_LABELS[toneLevel]}</span>
            </div>
            <input
              type="range"
              aria-labelledby="tone-label"
              aria-valuetext={TONE_LABELS[toneLevel]}
              min="1"
              max="4"
              step="1"
              class="slider"
              bind:value={toneLevel}
            />
          </div>

          <div class="field-row">
            <div class="field">
              <label for="return-select">Expected Return</label>
              <select id="return-select" class="select" bind:value={returnTime}>
                {#each RETURN_OPTIONS as r}
                  <option value={r}>{r}</option>
                {/each}
              </select>
            </div>

            <div class="field">
              <label for="emerg-select">Emergency Contact</label>
              <select id="emerg-select" class="select" bind:value={emergencyContact}>
                {#each EMERGENCY_OPTIONS as e}
                  <option value={e}>{e}</option>
                {/each}
              </select>
            </div>
          </div>
        </div>

        <OooOutputCard generatedText={generatedText} />
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 10000;
    background: rgba(0, 0, 0, 0.65);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
  }

  .modal {
    width: min(92vw, 640px);
    background: var(--bg);
    color: var(--ink);
    border: 1px solid var(--border-soft-deep);
    border-radius: 18px;
    box-shadow: 0 25px 60px rgba(0, 0, 0, 0.45);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .modal-header {
    padding: 1.5rem;
    border-bottom: 1px solid var(--border-soft-deep);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .badge {
    font-size: 0.65rem;
    font-weight: 700;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    background: var(--pink-deep, #fc9ce0);
    color: #fff;
    text-transform: uppercase;
  }

  .modal-title {
    margin: 0.4rem 0 0;
    font-size: 1.5rem;
    font-weight: 700;
  }

  .close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    color: var(--muted);
    cursor: pointer;
  }

  .modal-body {
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    max-height: 80vh;
    overflow-y: auto;
  }

  .control-section {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    background: var(--card-surface);
    padding: 1.2rem;
    border-radius: 12px;
    border: 1px solid var(--border-soft-deep);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    flex: 1;
  }

  .field-row {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .field-label {
    display: flex;
    justify-content: space-between;
    font-weight: 600;
    font-size: 0.9rem;
  }

  .tone-badge {
    color: var(--blue, #00bfff);
    font-weight: 700;
    font-size: 0.85rem;
  }

  .slider {
    width: 100%;
    accent-color: var(--blue, #00bfff);
    cursor: pointer;
  }

  .select {
    width: 100%;
    padding: 0.75rem 1rem;
    background: var(--bg);
    color: var(--ink);
    border: 1.5px solid var(--border-soft-deep);
    border-radius: 8px;
    font-family: inherit;
    font-size: 0.9rem;
  }

</style>
