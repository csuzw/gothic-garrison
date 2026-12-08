<script lang="ts">
  let { flag, name = '', size = 'md' }: { flag: string | null; name?: string; size?: 'sm' | 'md' } = $props();
  const isImage = $derived(flag ? flag.includes('/') : false);
  const imgClass = $derived(size === 'sm' ? 'h-3.5 w-auto max-w-8' : 'h-5 w-auto max-w-10');
  // Custom flags can be external links; hide them if they fail to load.
  let failedSrc = $state<string | null>(null);
</script>

{#if flag && failedSrc !== flag}
  {#if isImage}
    <img
      src={flag}
      alt="{name} flag"
      title={name || undefined}
      class="{imgClass} inline-block shrink-0 object-contain"
      referrerpolicy="no-referrer"
      onerror={() => (failedSrc = flag)}
    />
  {:else}
    <span class="shrink-0 leading-none" aria-label="{name} flag" title={name || undefined}>{flag}</span>
  {/if}
{/if}
