<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/i18n/index.js';
	import Button from '#lib/ui/Button.svelte';

	// Anything unexpected, and any unknown address, lands here (SPEC.md › Four states per screen):
	// a sentence saying what happened and what to do, and a way back to the path. Never the status
	// code or the error itself.
	const sentence = $derived(
		page.status !== 404
			? m.errorPage.unexpected
			: page.route.id === '/(play)/lesson/[id]'
				? m.errorPage.lessonNotFound
				: m.errorPage.notFound
	);
</script>

<svelte:head>
	<title>{m.errorPage.title} · {m.app.name}</title>
</svelte:head>

<main>
	<h1>{m.errorPage.title}</h1>
	<p role="alert">{sentence}</p>
	<Button href={resolve('/(tabs)')} wide>{m.errorPage.backHome}</Button>
</main>

<style>
	main {
		display: grid;
		gap: var(--space-16);
		max-width: var(--column-width);
		margin: 0 auto;
		padding: var(--space-48) var(--space-16);
		text-align: center;
	}

	h1 {
		margin: 0;
		font-size: var(--font-size-32);
	}

	p {
		margin: 0 0 var(--space-8);
		color: var(--color-text-muted);
	}
</style>
