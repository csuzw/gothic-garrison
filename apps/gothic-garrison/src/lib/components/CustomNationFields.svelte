<script lang="ts">
  import { onMount } from 'svelte';
  import NationFlag from '$lib/components/NationFlag.svelte';
  import { loadEmojiIndex, searchEmoji, type EmojiEntry } from '$lib/emoji-search';
  import { CUSTOM_NATION_NAME_MAX, normalizeCustomFlag } from '$lib/unit/types';

  // `flagInput` is the raw text; callers store normalizeCustomFlag(flagInput).
  // Typing words searches emoji ("wolf", "flag france"); picking one replaces the text.
  let { name = $bindable(''), flagInput = $bindable('') }: { name?: string; flagInput?: string } = $props();

  const QUICK_FLAGS = ['🏴', '🏳️', '🚩', '🏴‍☠️', '⚔️', '🛡️', '👑', '🦅', '🐺', '🐻', '🦁', '🐉', '💀', '✝️', '⚜️', '🌙', '⭐', '🔥'];

  let emojiIndex = $state<EmojiEntry[] | null>(null);
  let indexFailed = $state(false);
  onMount(() => {
    loadEmojiIndex()
      .then((i) => (emojiIndex = i))
      .catch(() => (indexFailed = true));
  });

  const flag = $derived(normalizeCustomFlag(flagInput));
  const isLink = $derived(/^https?:/i.test(flagInput.trim()));
  // Letters (and nothing link-like) means a search in progress.
  const query = $derived(!isLink && !flagInput.includes('/') && /[a-z]/i.test(flagInput) ? flagInput.trim() : '');
  const results = $derived(query && emojiIndex ? searchEmoji(emojiIndex, query) : []);
  const flagInvalid = $derived(flagInput.trim() !== '' && flag === null && !query);

  function pick(emoji: string) {
    flagInput = emoji;
  }
</script>

<div class="space-y-3">
  <label class="block">
    <span class="mb-1 block text-xs font-medium opacity-70">Nation name</span>
    <input
      class="input input-sm w-full"
      placeholder="Grand Duchy of Warsaw"
      maxlength={CUSTOM_NATION_NAME_MAX}
      bind:value={name}
    />
  </label>
  <div>
    <span class="mb-1 block text-xs font-medium opacity-70">Flag</span>
    <div class="mb-2 flex flex-wrap gap-1">
      {#each QUICK_FLAGS as f (f)}
        <button
          type="button"
          class="btn btn-sm btn-square text-base {flagInput === f ? 'btn-primary' : 'btn-ghost'}"
          onclick={() => (flagInput = flagInput === f ? '' : f)}
          aria-label="Use {f} as flag"
          aria-pressed={flagInput === f}
        >{f}</button>
      {/each}
    </div>
    <div class="flex items-center gap-2">
      <input
        class="input input-sm min-w-0 flex-1 {flagInvalid ? 'input-error' : ''}"
        placeholder="Search emoji (wolf, flag france…) or paste an image link"
        aria-label="Flag: search emoji or paste an image link"
        autocomplete="off"
        bind:value={flagInput}
        onkeydown={(e) => {
          if (e.key === 'Enter' && results.length > 0) {
            e.preventDefault();
            pick(results[0].emoji);
          }
        }}
      />
      <span class="flex h-8 w-10 shrink-0 items-center justify-center rounded bg-base-100" aria-hidden="true">
        <NationFlag {flag} name={name || 'Custom nation'} />
      </span>
    </div>

    {#if query}
      {#if results.length > 0}
        <div class="mt-2 flex max-h-40 flex-wrap gap-1 overflow-y-auto rounded bg-base-100 p-1" role="listbox" aria-label="Matching emoji">
          {#each results as r (r.emoji)}
            <button
              type="button"
              role="option"
              aria-selected="false"
              class="btn btn-ghost btn-sm btn-square text-lg"
              title={r.name}
              aria-label="Use {r.emoji} {r.name} as flag"
              onclick={() => pick(r.emoji)}
            >{r.emoji}</button>
          {/each}
        </div>
        <p class="mt-1 text-xs opacity-50">Tap an emoji to use it (Enter picks the first).</p>
      {:else if emojiIndex}
        <p class="mt-1 text-xs text-error">No emoji match “{query}”. Try another word, or paste an https:// link.</p>
      {:else if indexFailed}
        <p class="mt-1 text-xs text-error">Emoji search couldn't load. Use your keyboard's emoji picker, or paste an https:// link.</p>
      {:else}
        <p class="mt-1 text-xs opacity-50">Loading emoji…</p>
      {/if}
    {:else if flagInvalid}
      <p class="mt-1 text-xs text-error">Use an emoji or a link starting with https://</p>
    {:else}
      <p class="mt-1 text-xs opacity-50">Image links are loaded from their site, so they won't show offline.</p>
    {/if}
  </div>
</div>
