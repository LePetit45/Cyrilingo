<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	// A labeled text field of a form, with an optional hint under it.
	let {
		label,
		hint,
		value = $bindable(''),
		id,
		...rest
	}: HTMLInputAttributes & { label: string; hint?: string; id: string } = $props();
</script>

<div class="field">
	<label for={id}>{label}</label>
	<input {id} bind:value aria-describedby={hint ? `${id}-hint` : undefined} {...rest} />
	{#if hint}
		<p id="{id}-hint" class="hint">{hint}</p>
	{/if}
</div>

<style>
	.field {
		display: grid;
		gap: var(--space-6);
	}

	label {
		font-weight: 800;
	}

	input {
		width: 100%;
		min-height: 3.25rem;
		padding: var(--space-8) var(--space-16);
		font: inherit;
		font-size: var(--font-size-18);
		font-weight: 700;
		color: var(--color-text);
		background: var(--color-surface-muted);
		border: 2px solid var(--color-border-dark);
		border-radius: var(--radius-md);
	}

	input:focus {
		border-color: var(--color-accent);
		background: var(--color-surface);
	}

	.hint {
		margin: 0;
		font-size: var(--font-size-14);
		color: var(--color-text-muted);
	}
</style>
