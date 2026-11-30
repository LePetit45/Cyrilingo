<script lang="ts">
	import type { Snippet } from 'svelte';
	import { toLowercase, type BulgarianLetter } from '@cyrilingo/core/alphabet.js';
	import { CARD_EXAMPLES } from '@cyrilingo/core/content/corpus.js';
	import { LETTERS } from '@cyrilingo/core/content/letters.js';
	import { content } from '@cyrilingo/core/content/i18n/index.js';
	import { m } from '#lib/i18n/index.js';
	import AudioButton from './AudioButton.svelte';
	import Cyrillic from './Cyrillic.svelte';
	import { officialOf, phoneticOf, phoneticReading, translationOf } from './letters.js';
	import HighlightedReading from './HighlightedReading.svelte';

	// Letter discovery card (spec §5.1): glyphs, sound, both transliterations, examples and notes.
	// Used in lessons and on the alphabet screen.
	// The eyebrow can be left out where the screen already says it (« Lettre 1 sur 3 » in lessons),
	// or replaced by a header of the screen's own (the alphabet window's ✕ and learned state).
	let {
		letter,
		eyebrow = m.card.letter,
		header
	}: { letter: BulgarianLetter; eyebrow?: string | null; header?: Snippet } = $props();

	const data = $derived(LETTERS[letter]);
	const text = $derived(content.letters[letter]);
	const lower = $derived(toLowercase(letter));
	const official = $derived(officialOf(letter));
</script>

<article class="card" aria-labelledby="card-{letter}">
	{#if header}
		{@render header()}
	{:else if eyebrow}
		<p class="eyebrow">{eyebrow}</p>
	{/if}
	<h2 id="card-{letter}" class="glyphs">
		<Cyrillic>{letter}</Cyrillic>
		<Cyrillic>{lower}</Cyrillic>
	</h2>
	{#if data.taughtAs}
		<p class="taught-as"><Cyrillic>{data.taughtAs}</Cyrillic></p>
	{/if}

	<section class="sound" aria-label={m.card.sound}>
		<div class="reading">
			<span class="label">{m.card.readAs}</span>
			<span class="phonetic">« {phoneticOf(letter)} »</span>
			{#if official !== phoneticOf(letter)}
				<span class="official">{m.card.official} : {official}</span>
			{/if}
			<AudioButton name={letter} autoplay />
		</div>
		<p class="sound-text">{text.sound}</p>
	</section>

	<section>
		<h3>{m.card.examples}</h3>
		<ul class="examples">
			{#each CARD_EXAMPLES[letter] as word (word)}
				<li>
					<HighlightedReading reading={word} {letter} />
					<span class="translit">{phoneticReading(word)}</span>
					<span class="translation">{translationOf(word)}</span>
				</li>
			{/each}
		</ul>
	</section>

	{#if text.note || data.distinctBulgarianLowercase}
		<section class="note">
			<h3>{m.card.note}</h3>
			{#if text.note}<p>{text.note}</p>{/if}
			{#if data.distinctBulgarianLowercase}
				<p class="standard">
					{m.card.standardShape}
					<span class="standard-glyph" lang="ru">{lower}</span>
				</p>
			{/if}
		</section>
	{/if}
</article>

<style>
	.card {
		display: grid;
		gap: var(--space-12);
		padding: var(--space-16) var(--space-20) var(--space-20);
		background: var(--color-surface);
		border: 2px solid var(--color-border);
		border-radius: var(--radius-lg);
		box-shadow: 0 5px 0 var(--color-border-dark);
	}

	.eyebrow {
		margin: 0;
		font-size: var(--font-size-14);
		font-weight: 900;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-align: center;
		color: var(--color-primary-dark);
	}

	.glyphs {
		display: flex;
		justify-content: center;
		align-items: baseline;
		gap: var(--space-20);
		margin: 0;
		font-size: var(--font-size-80);
		line-height: 1;
	}

	.taught-as {
		margin: calc(-1 * var(--space-8)) 0 0;
		font-size: var(--font-size-30);
		font-weight: 900;
		text-align: center;
		color: var(--color-accent-dark);
	}

	/* Some air between the glyphs and the reading box. */
	.sound {
		margin-top: var(--space-32);
		gap: var(--space-6);
		padding: var(--space-10) var(--space-14) var(--space-12);
		background: var(--color-surface-muted);
		border-radius: var(--radius-md);
	}

	.reading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--space-4) var(--space-12);
	}

	.sound-text {
		font-size: var(--font-size-16);
		line-height: 1.4;
		text-align: center;
	}

	.label {
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.phonetic {
		font-size: var(--font-size-28);
		font-weight: 900;
		color: var(--color-primary-dark);
	}

	/* Short phone screens: smaller glyphs, so the whole card fits without scrolling. */
	@media (max-height: 700px) {
		.card {
			padding: var(--space-14) var(--space-16) var(--space-16);
		}

		.glyphs {
			font-size: var(--font-size-56);
		}

		.sound {
			margin-top: var(--space-8);
		}
	}

	.official {
		font-size: var(--font-size-15);
		color: var(--color-text-muted);
	}

	section {
		display: grid;
		gap: var(--space-4);
	}

	h3 {
		margin: 0;
		font-size: var(--font-size-14);
		font-weight: 900;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	p {
		margin: 0;
	}

	.examples {
		display: grid;
		gap: var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.examples li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--space-10);
		font-size: var(--font-size-20);
		font-weight: 800;
	}

	.translit {
		font-size: var(--font-size-16);
		color: var(--color-primary-dark);
	}

	.translation {
		font-size: var(--font-size-16);
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.translation::before {
		content: '· ';
	}

	.note {
		padding: var(--space-12);
		font-size: var(--font-size-15);
		background: var(--color-accent-light);
		border-radius: var(--radius-md);
	}

	.standard-glyph {
		font-size: var(--font-size-28);
		font-weight: 800;
		line-height: 1;
		vertical-align: -0.1em;
	}
</style>
