<script lang="ts">
	import type { BulgarianLetter } from '@cyrilingo/core/alphabet.js';
	import { isWord } from '@cyrilingo/core/content/corpus.js';
	import { lettersMissed, type Question } from '@cyrilingo/core/engine/questions.js';
	import {
		answer,
		createSession,
		currentQuestion,
		isFinished,
		missTry,
		pass,
		progress,
		summarize,
		type Session,
		type Summary
	} from '@cyrilingo/core/engine/session.js';
	import { shuffle } from '@cyrilingo/core/random.js';
	import { tick } from 'svelte';
	import { checkReading, type ReadingCheck } from '@cyrilingo/core/reading.js';
	import { m } from '#lib/i18n/index.js';
	import { playEffect, vibrateWrong } from '../audio/effects.js';
	import AudioButton from '../AudioButton.svelte';
	import BottomBar from '../BottomBar.svelte';
	import Button from '../Button.svelte';
	import Cyrillic from '../Cyrillic.svelte';
	import { letterGlyph, phoneticOf, soundChoiceText } from '../letters.js';
	import { app } from '../state/app.svelte.js';
	import ChoiceButtons, { type Choice } from './ChoiceButtons.svelte';
	import Feedback from './Feedback.svelte';
	import ReadAloud from './ReadAloud.svelte';
	import { canRetry, type ReadAloudResult } from './read-aloud.js';
	import ReadingInput from './ReadingInput.svelte';
	import SessionHeader from './SessionHeader.svelte';

	// Plays a list of questions (spec §4.5): lessons and free review repeat missed questions until
	// each one is answered correctly; the exam counts every answer once. Read-aloud questions are
	// never repeated: 2 tries, then the lesson moves on (SPEC.md › The model feature).
	let {
		questions,
		repeatMisses,
		quitTitle,
		quitMessage,
		quitHref,
		onfinish
	}: {
		questions: readonly Question[];
		repeatMisses: boolean;
		quitTitle?: string;
		quitMessage?: string;
		/** Where leaving goes; the path by default. */
		quitHref?: string;
		onfinish: (summary: Summary) => void;
	} = $props();

	interface Result {
		correct: boolean;
		dontKnow: boolean;
		selectedKey?: string;
		check?: ReadingCheck;
		/** Verdict of a read-aloud try. */
		speech?: ReadAloudResult;
		missedLetters: BulgarianLetter[];
	}

	// The questions of a session never change: the page remounts the player to start over.
	// svelte-ignore state_referenced_locally
	let session = $state(createSession(questions, { repeatMisses }));
	/** Counts questions shown, so a repeated question is a fresh screen with reshuffled choices. */
	let shown = $state(0);
	let result = $state<Result | undefined>();
	let typed = $state('');
	let shaking = $state(false);
	let prompt: HTMLElement | undefined = $state();
	/** Read-aloud tries made on the current question. */
	let speechTries = $state(0);

	const question = $derived(currentQuestion(session));
	const canCheck = $derived(typed.trim() !== '');

	const choices = $derived.by((): Choice[] => {
		void shown;
		if (!question || question.kind === 'reading' || question.kind === 'readAloud') return [];
		const choices: Choice[] =
			question.kind === 'letterToSound'
				? question.choices.map((choice) => ({
						key: 'letter' in choice ? choice.letter : `latin:${choice.latin}`,
						label: soundChoiceText(choice),
						cyrillic: false
					}))
				: question.choices.map((letter) => ({
						key: letter,
						label: letterGlyph(letter),
						cyrillic: true
					}));
		// The engine shuffles choices once; a repeated question must not be answerable by position.
		return shuffle(choices, Math.random);
	});

	function record(next: Omit<Result, 'missedLetters'>) {
		if (!question || result) return;
		result = {
			...next,
			missedLetters: next.correct ? [] : lettersMissed(question, next.check)
		};
		if (app.settings.soundEffects) playEffect(next.correct ? 'correct' : 'wrong');
		revealAnswer();
		if (!next.correct) {
			vibrateWrong();
			shaking = true;
		}
	}

	// The feedback panel covers the bottom of the screen: on short screens, scroll so the answers
	// end just above it. Two frames let the space kept for the taller panel settle first.
	function revealAnswer() {
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
				window.scrollTo({
					top: document.documentElement.scrollHeight,
					behavior: reduce ? 'auto' : 'smooth'
				});
			})
		);
	}

	function choose(key: string) {
		if (!question || question.kind === 'reading' || question.kind === 'readAloud') return;
		record({ correct: key === question.letter, dontKnow: false, selectedKey: key });
	}

	function submitReading() {
		if (!question || question.kind !== 'reading' || !canCheck) return;
		const check = checkReading(question.reading, typed);
		record({ correct: check.correct, dontKnow: false, check });
	}

	function dontKnow(event: MouseEvent) {
		// "Je ne sais pas" sits where Continue was: the second click of a double click or double
		// tap on Continue must not answer the next question.
		if (event.detail > 1) return;
		record({ correct: false, dontKnow: true });
	}

	function heard(speech: ReadAloudResult) {
		if (!question || question.kind !== 'readAloud' || result) return;
		speechTries++;
		const correct = speech.outcome === 'match';
		result = { correct, dontKnow: false, speech, missedLetters: [] };
		if (speech.outcome !== 'unavailable') {
			if (app.settings.soundEffects) playEffect(correct ? 'correct' : 'wrong');
			if (!correct) vibrateWrong();
		}
		revealAnswer();
	}

	/** The second try at a read-aloud question: the first counts as missed (AC-43). */
	function retry() {
		session = missTry(session);
		result = undefined;
		window.scrollTo({ top: 0 });
	}

	/** « Je ne peux pas parler »: no more read-aloud questions in this lesson (AC-41). */
	function cantSpeak(event: MouseEvent) {
		if (event.detail > 1 || result) return;
		void advance(pass(session, { dropReadAloud: true }));
	}

	function next() {
		if (!result) return;
		const speech = result.speech;
		if (!speech) return advance(answer(session, result));
		if (speech.outcome === 'match') return advance(answer(session, { correct: true }));
		// Unavailable: the remaining read-aloud questions go too (AC-41). After 2 failed tries,
		// the question is passed without penalty (AC-43).
		return advance(
			speech.outcome === 'unavailable'
				? pass(session, { dropReadAloud: true })
				: pass(missTry(session))
		);
	}

	async function advance(nextSession: Session) {
		session = nextSession;
		result = undefined;
		speechTries = 0;
		typed = '';
		shaking = false;
		shown++;
		if (isFinished(session)) {
			onfinish(summarize(session));
			return;
		}
		// Move focus to the new question, as the Continue button that had it is gone. A reading
		// on a desktop focuses its text field instead.
		await tick();
		window.scrollTo({ top: 0 });
		if (
			currentQuestion(session)?.kind !== 'reading' ||
			!document.querySelector('#reading-answer')
		) {
			prompt?.focus({ preventScroll: true });
		}
	}
</script>

<SessionHeader progress={progress(session)} {quitTitle} {quitMessage} {quitHref} />

<p class="visually-hidden" role="status">
	{result ? (result.correct ? m.feedback.announceCorrect : m.feedback.announceWrong) : ''}
</p>

{#if question}
	{#key shown}
		<section class={['question', { shaking }]} onanimationend={() => (shaking = false)}>
			{#if question.kind === 'letterToSound'}
				<h1 class="prompt" tabindex="-1" bind:this={prompt}>{m.question.letterToSound}</h1>
				<p class="shown letter"><Cyrillic>{letterGlyph(question.letter)}</Cyrillic></p>
				<ChoiceButtons
					{choices}
					correctKey={question.letter}
					selectedKey={result?.selectedKey}
					revealed={result !== undefined}
					onchoose={choose}
				/>
			{:else if question.kind === 'soundToLetter'}
				<h1 class="prompt" tabindex="-1" bind:this={prompt}>{m.question.soundToLetter}</h1>
				<div class="shown sound">
					<span>{m.common.quote(phoneticOf(question.letter))}</span>
					<AudioButton name={question.letter} autoplay />
				</div>
				<ChoiceButtons
					{choices}
					correctKey={question.letter}
					selectedKey={result?.selectedKey}
					revealed={result !== undefined}
					onchoose={choose}
				/>
			{:else if question.kind === 'readAloud'}
				<h1 class="prompt" tabindex="-1" bind:this={prompt}>{m.question.readAloud}</h1>
				<p class="shown word"><Cyrillic>{question.word}</Cyrillic></p>
				<div class="input">
					<ReadAloud word={question.word} disabled={result !== undefined} onresult={heard} />
				</div>
			{:else}
				<h1 class="prompt" tabindex="-1" bind:this={prompt}>
					{isWord(question.reading) ? m.question.readWord : m.question.readSyllable}
				</h1>
				<p class="shown word"><Cyrillic>{question.reading}</Cyrillic></p>
				<div class="input">
					<ReadingInput
						bind:value={typed}
						disabled={result !== undefined}
						onsubmit={submitReading}
					/>
				</div>
			{/if}
		</section>
	{/key}

	<!-- The actions, replaced by the feedback once answered. -->
	{#if result}
		<BottomBar
			tone={result.speech?.outcome === 'unavailable'
				? 'info'
				: result.correct
					? 'correct'
					: 'wrong'}
		>
			<Feedback
				{question}
				correct={result.correct}
				dontKnow={result.dontKnow}
				check={result.check}
				speech={result.speech}
				onretry={result.speech && canRetry(result.speech, speechTries) ? retry : undefined}
				oncontinue={next}
			/>
		</BottomBar>
	{:else if question.kind === 'readAloud'}
		<BottomBar actions>
			<Button variant="secondary" class="side" onclick={cantSpeak}>{m.question.cantSpeak}</Button>
		</BottomBar>
	{:else}
		<BottomBar actions>
			<Button variant="secondary" class="side" onclick={dontKnow}>{m.question.dontKnow}</Button>
			{#if question.kind === 'reading'}
				<Button class="grow" disabled={!canCheck} onclick={submitReading}>{m.question.check}</Button
				>
			{/if}
		</BottomBar>
	{/if}
{/if}

<style>
	.question {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--space-16);
		padding-top: var(--space-16);
	}

	.shaking {
		animation: shake 400ms ease-in-out;
	}

	.prompt {
		margin: 0;
		font-size: var(--font-size-22);
	}

	.shown {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-16);
		min-height: 8rem;
		margin: 0;
		font-weight: 900;
		line-height: 1.1;
		text-align: center;
	}

	.letter {
		font-size: var(--font-size-96);
	}

	/* Short phone screens: more room for the feedback panel. */
	@media (max-height: 700px) {
		.shown {
			min-height: 6rem;
		}

		.letter {
			font-size: var(--font-size-76);
		}
	}

	.sound {
		font-size: var(--font-size-52);
		color: var(--color-primary-dark);
	}

	.word {
		font-size: clamp(var(--font-size-40), 13vw, var(--font-size-64));
		overflow-wrap: anywhere;
	}

	.input {
		margin-top: auto;
	}

	@media (min-width: 900px) {
		/* No in-app keyboard here: the text field stays next to the word. */
		.input {
			margin-top: var(--space-16);
		}
	}

	@keyframes shake {
		20%,
		60% {
			transform: translateX(-8px);
		}
		40%,
		80% {
			transform: translateX(8px);
		}
	}
</style>
