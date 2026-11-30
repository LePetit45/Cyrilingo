<script lang="ts">
	import { m } from '#lib/i18n/index.js';
	import Icon from '../Icon.svelte';

	// In-app keyboard for touch devices (spec §5.4): no autocorrect, no layout jump. Answers are
	// checked with the session's « Vérifier » button. Its rows follow the interface language
	// (AZERTY in French, QWERTY in English); a Cyrillic layout can be passed for dictation later.
	let {
		layout,
		disabled = false,
		onkey,
		onbackspace
	}: {
		/** Rows of keys; the interface language's layout when left out. */
		layout?: readonly string[];
		disabled?: boolean;
		onkey: (key: string) => void;
		onbackspace: () => void;
	} = $props();

	const rows = $derived(layout ?? m.keyboard.layout);
</script>

<div class="keyboard" role="group" aria-label={m.keyboard.label}>
	{#each rows as row, rowIndex (row)}
		<div class="row">
			{#each row as key (key)}
				<button type="button" class="key" {disabled} onclick={() => onkey(key)}>{key}</button>
			{/each}
			{#if rowIndex === rows.length - 1}
				<button
					type="button"
					class="key wide"
					{disabled}
					onclick={onbackspace}
					aria-label={m.keyboard.backspace}
				>
					<Icon name="backspace" size={22} />
				</button>
			{/if}
		</div>
	{/each}
</div>

<style>
	.keyboard {
		display: grid;
		gap: var(--space-6);
		padding: var(--space-8) var(--space-4) 0;
		user-select: none;
	}

	.row {
		display: flex;
		justify-content: center;
		gap: var(--space-4);
	}

	.key {
		display: grid;
		place-items: center;
		flex: 0 1 2.5rem;
		min-width: 0;
		height: 3rem;
		padding: 0;
		font-size: var(--font-size-22);
		font-weight: 700;
		color: var(--color-text);
		background: var(--color-surface);
		border: 1.5px solid var(--color-border-dark);
		border-radius: var(--radius-sm);
		box-shadow: 0 3px 0 var(--color-border-dark);
		touch-action: manipulation;
		cursor: pointer;
	}

	.key:active:not(:disabled) {
		transform: translateY(3px);
		box-shadow: none;
		background: var(--color-surface-muted);
	}

	.key.wide {
		flex-basis: 4rem;
	}
</style>
