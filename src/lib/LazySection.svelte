<script>
  // Mounts a below-the-fold component only when it nears the viewport, so its
  // code is fetched later. `load` returns the dynamic import; `props` is passed on.
  import { onMount } from 'svelte';
  import { forceMountBelow } from './lazyStore.js';

  export let load;
  export let props = {};

  let el;
  let Comp = null;
  let started = false;

  function start() {
    if (started) return;
    started = true;
    load().then((mod) => (Comp = mod.default));
  }

  onMount(() => {
    const unsubscribe = forceMountBelow.subscribe((on) => on && start());
    if (typeof IntersectionObserver === 'undefined') {
      start();
      return unsubscribe;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      },
      { rootMargin: '900px 0px' }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      unsubscribe();
    };
  });
</script>

<div bind:this={el} class="lazy-section" class:pending={!Comp}>
  {#if Comp}
    <Comp {...props} />
  {/if}
</div>

<style>
  /* Keeps the page's length roughly right before a section has loaded. */
  .pending {
    min-height: 50vh;
  }
</style>
