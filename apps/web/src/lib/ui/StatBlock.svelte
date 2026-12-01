<script lang="ts">
	// A score block of the end screens (spec §6): a colored band with the label, above a white box
	// with the value.
	let {
		label,
		value,
		tone = 'success'
	}: { label: string; value: string | number; tone?: 'success' | 'accent' | 'error' } = $props();
</script>

<div class={['stat', tone]}>
	<span class="label">{label}</span>
	<span class="value">{value}</span>
</div>

<style>
	.stat {
		--tone: var(--color-success-dark);
		display: grid;
		flex: 1;
		overflow: hidden;
		text-align: center;
		background: var(--tone);
		border: 2px solid var(--tone);
		border-radius: var(--radius-md);
	}

	.accent {
		--tone: var(--color-accent-dark);
	}

	.error {
		--tone: var(--color-error-dark);
	}

	.label {
		padding: var(--space-4) var(--space-8);
		font-size: var(--font-size-12);
		font-weight: 900;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--color-text-inverse);
	}

	.value {
		padding: var(--space-10) 0;
		font-size: var(--font-size-24);
		font-weight: 900;
		color: var(--tone);
		background: var(--color-surface);
		border-radius: var(--radius-md-inner);
	}
</style>
