<script lang="ts">
	import { onMount } from 'svelte';
	import Spinner from '#lib/ui/Spinner.svelte';
	import { cyrillicFontReady, loadCyrillicFont } from '#lib/ui/state/fonts.svelte.js';
	import type { LayoutProps } from './$types';

	// Lessons, free review and the exam take the whole screen, without the tab bar (spec §7.2).
	// They show once the Cyrillic font is loaded, with a spinner meanwhile (SPEC.md › Four states).
	let { children }: LayoutProps = $props();

	onMount(loadCyrillicFont);
</script>

<main>
	{#if cyrillicFontReady()}
		{@render children()}
	{:else}
		<Spinner />
	{/if}
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		max-width: var(--column-width);
		min-height: 100dvh;
		margin: 0 auto;
		padding: var(--space-12) var(--space-16) calc(var(--space-16) + env(safe-area-inset-bottom));
		/* The answer feedback slides in from below: it must not stretch the page while it does. */
		overflow: clip;
	}

	@media (min-width: 900px) {
		main {
			max-width: 37.5rem;
			padding-top: var(--space-32);
		}
	}
</style>
