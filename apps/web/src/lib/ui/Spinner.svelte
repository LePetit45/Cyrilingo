<script lang="ts">
	import { m } from '#lib/i18n/index.js';

	// The loading state of a screen (SPEC.md › Four states per screen): a turning ring, announced
	// to screen readers. It fades in after a short delay, so a fast load shows no flash.
	let { label = m.common.loading }: { label?: string } = $props();
</script>

<p class="spinner" role="status">
	<span class="ring" aria-hidden="true"></span>
	<span class="visually-hidden">{label}</span>
</p>

<style>
	.spinner {
		display: grid;
		place-items: center;
		margin: 0;
		padding: var(--space-48) 0;
		animation: appear 200ms 300ms both;
	}

	.ring {
		width: 3rem;
		height: 3rem;
		border: 5px solid var(--color-border);
		border-top-color: var(--color-accent);
		border-radius: 50%;
		animation: spin 800ms linear infinite;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}
</style>
