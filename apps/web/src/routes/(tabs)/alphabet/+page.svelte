<script lang="ts">
	import {
		BULGARIAN_ALPHABET,
		toLowercase,
		type BulgarianLetter
	} from '@cyrilingo/core/alphabet.js';
	import { isLetterLearned } from '@cyrilingo/core/progress.js';
	import { m } from '#lib/i18n/index.js';
	import Cyrillic from '#lib/ui/Cyrillic.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import LetterCard from '#lib/ui/LetterCard.svelte';
	import ProgressBar from '#lib/ui/ProgressBar.svelte';
	import Spinner from '#lib/ui/Spinner.svelte';
	import { app } from '#lib/ui/state/app.svelte.js';
	import { cyrillicFontReady, loadCyrillicFont } from '#lib/ui/state/fonts.svelte.js';
	import { onMount } from 'svelte';

	// The 30 letters, learned (their lesson is completed, in green) or not yet (in white) (spec §6,
	// §7.1). Any letter opens its discovery card, learned or not (free navigation, spec §4.2). The
	// letters show once their font is loaded, with a spinner meanwhile (SPEC.md › Four states).
	onMount(loadCyrillicFont);

	const learnedCount = $derived(
		BULGARIAN_ALPHABET.filter((letter) => isLetterLearned(app.progress, letter)).length
	);

	let selected = $state<BulgarianLetter | undefined>();
	let dialog: HTMLDialogElement | undefined = $state();

	function open(letter: BulgarianLetter) {
		selected = letter;
		dialog?.showModal();
	}
</script>

<svelte:head>
	<title>{m.alphabet.title} · {m.app.name}</title>
</svelte:head>

<h1>{m.alphabet.title}</h1>
<div class="progress">
	<p class="count">{m.alphabet.learnedCount(learnedCount, BULGARIAN_ALPHABET.length)}</p>
	<ProgressBar value={learnedCount / BULGARIAN_ALPHABET.length} />
</div>
{#if learnedCount === 0}
	<p class="empty">{m.alphabet.none}</p>
{/if}

{#if !cyrillicFontReady()}
	<Spinner />
{:else}
	<ul class="grid">
		{#each BULGARIAN_ALPHABET as letter (letter)}
			{@const learned = isLetterLearned(app.progress, letter)}
			<li>
				<button
					type="button"
					class={['letter', { learned }]}
					onclick={() => open(letter)}
					aria-label="{letter}, {learned ? m.alphabet.learned : m.alphabet.notLearned}"
				>
					<Cyrillic>{letter}{toLowercase(letter)}</Cyrillic>
				</button>
			</li>
		{/each}
	</ul>
{/if}

<dialog
	bind:this={dialog}
	aria-label={selected}
	onclose={() => (selected = undefined)}
	onclick={(event) => {
		if (event.target === dialog) dialog?.close();
	}}
>
	{#if selected}
		{@const learned = isLetterLearned(app.progress, selected)}
		<LetterCard letter={selected}>
			{#snippet header()}
				<div class="card-header">
					<button
						type="button"
						class="close"
						aria-label={m.common.close}
						onclick={() => dialog?.close()}
					>
						<Icon name="close" size={28} />
					</button>
					<p class={['status', { learned }]}>
						{#if learned}<Icon name="check" size={18} />{/if}
						{learned ? m.alphabet.learned : m.alphabet.notLearned}
					</p>
				</div>
			{/snippet}
		</LetterCard>
	{/if}
</dialog>

<style>
	h1 {
		margin: 0;
		font-size: var(--font-size-32);
	}

	.progress {
		display: grid;
		gap: var(--space-8);
		margin: var(--space-4) 0 var(--space-24);
	}

	.count {
		margin: 0;
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.empty {
		margin: calc(-1 * var(--space-8)) 0 var(--space-24);
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: var(--space-10);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.letter {
		display: grid;
		place-items: center;
		width: 100%;
		aspect-ratio: 1;
		padding: 0;
		font-size: var(--font-size-26);
		font-weight: 800;
		color: var(--color-text-muted);
		background: var(--color-surface);
		border: 2px solid var(--color-border);
		border-radius: var(--radius-md);
		box-shadow: 0 4px 0 var(--color-border-dark);
		cursor: pointer;
		touch-action: manipulation;
	}

	.letter:active {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--color-border-dark);
	}

	.letter.learned {
		color: var(--color-text-inverse);
		background: var(--color-primary);
		border-color: var(--color-primary-dark);
		box-shadow: 0 4px 0 var(--color-primary-dark);
	}

	.letter.learned:active {
		box-shadow: 0 1px 0 var(--color-primary-dark);
	}

	dialog {
		width: min(calc(100% - 1.5rem), 28rem);
		max-height: calc(100dvh - 2rem);
		padding: 0;
		overflow-y: auto;
		background: transparent;
		border: none;
	}

	dialog[open] {
		animation: rise 200ms ease-out;
	}

	dialog::backdrop {
		background: var(--color-backdrop);
	}

	/* Same layout as the lesson header: ✕ on the left, the label centered on the card. */
	.card-header {
		display: flex;
		align-items: center;
		margin: calc(-1 * var(--space-8)) calc(-1 * var(--space-12)) 0;
	}

	.close {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		color: var(--color-text-muted);
		background: none;
		border: none;
		border-radius: 50%;
		cursor: pointer;
	}

	.close:hover {
		background: var(--color-surface-muted);
	}

	.status {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: var(--space-4);
		margin: 0 var(--space-44) 0 0;
		font-size: var(--font-size-14);
		font-weight: 900;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	.status.learned {
		color: var(--color-primary-dark);
	}

	@keyframes rise {
		from {
			transform: translateY(2rem);
			opacity: 0;
		}
	}
</style>
