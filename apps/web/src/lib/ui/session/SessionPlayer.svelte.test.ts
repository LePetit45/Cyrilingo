import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import type { Word } from '@cyrilingo/core/content/corpus.js';
import type { Question } from '@cyrilingo/core/engine/questions.js';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { MicrophoneError, startRecording } from '../audio/recorder.js';
import { asGuest, asSignedIn, collapse, listOf, listServer, textOf } from '../testing/component.js';
import SessionPlayer from './SessionPlayer.svelte';

// The microphone: a recording that ends when the learner taps again.
vi.mock('../audio/recorder.js', async (importOriginal) => ({
	...(await importOriginal<object>()),
	startRecording: vi.fn()
}));

function microphone() {
	vi.mocked(startRecording).mockImplementation(async () => {
		let stop = () => {};
		const finished = new Promise<Uint8Array>((resolve) => {
			stop = () => resolve(new Uint8Array([1, 2, 3]));
		});
		return { finished, stop, cancel: () => {} };
	});
}

const readAloud = (word: string): Question => ({ kind: 'readAloud', word: word as Word });
const reading = (word: string): Question => ({ kind: 'reading', reading: word as Word });
const onfinish = vi.fn();

async function play(questions: Question[], repeatMisses = true) {
	return render(SessionPlayer, { questions, repeatMisses, onfinish });
}

/** Taps the microphone, reads, and taps it again. */
async function readOut() {
	await page.getByRole('button', { name: m.question.startRecording, exact: true }).click();
	await expect.element(page.getByText(m.question.listening)).toBeVisible();
	await page.getByRole('button', { name: m.question.stopRecording }).click();
}

const continueButton = () => page.getByRole('button', { name: m.common.continue });

beforeEach(() => {
	asSignedIn();
	microphone();
});

afterEach(() => onfinish.mockReset());

describe('read-aloud questions', () => {
	it('[AC-43] shows what was heard, gives a second try, and counts a right second try', async () => {
		vi.mocked(api.recognizeSpeech)
			.mockResolvedValueOnce({ ok: true, value: { outcome: 'mismatch', heard: 'кутка' } })
			.mockResolvedValueOnce({ ok: true, value: { outcome: 'match' } });
		await play([readAloud('котка')]);
		await expect.element(page.getByText(m.question.readAloudHint)).toBeVisible();

		await readOut();
		await expect.element(page.getByText(collapse(m.feedback.heard))).toBeVisible();
		await expect.element(page.getByText('кутка')).toBeVisible();
		expect(api.recognizeSpeech).toHaveBeenCalledWith('котка', new Uint8Array([1, 2, 3]));
		await page.getByRole('button', { name: m.feedback.retry }).click();

		await readOut();
		await expect.element(page.getByText(m.feedback.wrong)).not.toBeInTheDocument();
		await continueButton().click();
		expect(onfinish).toHaveBeenCalledWith(expect.objectContaining({ total: 1, firstTry: 0 }));
	});

	it('[AC-43] passes the question without penalty after 2 tries where nothing was heard', async () => {
		vi.mocked(api.recognizeSpeech).mockResolvedValue({
			ok: true,
			value: { outcome: 'not_understood' }
		});
		await play([readAloud('котка'), reading('мама')]);
		await readOut();
		await expect.element(page.getByText(m.feedback.notHeard)).toBeVisible();
		await expect.element(page.getByText(m.feedback.notHeardHint)).toBeVisible();
		await page.getByRole('button', { name: m.feedback.retry }).click();
		await readOut();
		await expect.element(page.getByText(m.feedback.passed)).toBeVisible();
		await continueButton().click();
		await expect.element(page.getByRole('heading', { name: m.question.readWord })).toBeVisible();
	});

	it('[AC-44] goes on without read-aloud questions when the check is unavailable', async () => {
		vi.mocked(api.recognizeSpeech).mockResolvedValueOnce({
			ok: false,
			error: 'speech_quota_reached'
		});
		await play([readAloud('котка'), readAloud('мама'), reading('мама')]);
		await readOut();
		await expect.element(page.getByText(m.feedback.unavailableTitle)).toBeVisible();
		await expect.element(page.getByText(m.feedback.unavailable.quota)).toBeVisible();
		await continueButton().click();
		await expect.element(page.getByRole('heading', { name: m.question.readWord })).toBeVisible();
	});

	it('[AC-41] a refused microphone passes the question', async () => {
		vi.mocked(startRecording).mockRejectedValueOnce(new MicrophoneError('denied'));
		await play([readAloud('котка')]);
		await page.getByRole('button', { name: m.question.startRecording, exact: true }).click();
		await expect.element(page.getByText(m.feedback.unavailable.denied)).toBeVisible();
		await continueButton().click();
		expect(onfinish).toHaveBeenCalledWith(expect.objectContaining({ total: 0 }));
	});

	it('[AC-48] says it is checking while it waits for the answer', async () => {
		let answer: (value: Awaited<ReturnType<typeof api.recognizeSpeech>>) => void = () => {};
		vi.mocked(api.recognizeSpeech).mockReturnValueOnce(
			new Promise((resolve) => (answer = resolve))
		);
		await play([readAloud('котка')]);
		await readOut();
		await expect.element(page.getByText(m.question.analyzing)).toBeVisible();
		answer({ ok: true, value: { outcome: 'match' } });
		await expect.element(continueButton()).toBeVisible();
	});
});

describe('answer feedback', () => {
	it('[AC-35] adds the word of a reading to a list, signed in', async () => {
		listServer([listOf('a', 'Animaux')]);
		await play([reading('котка')]);
		await userEvent.keyboard('kotka{Enter}');
		await page.getByRole('button', { name: m.lists.addToList }).click();
		await page.getByRole('button', { name: /^Animaux/ }).click();
		expect(api.addWordToList).toHaveBeenCalledWith('a', 'котка');
	});

	it('has no list button for a guest', async () => {
		asGuest();
		await play([reading('котка')]);
		await userEvent.keyboard('kotka{Enter}');
		await expect.element(continueButton()).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: m.lists.addToList }))
			.not.toBeInTheDocument();
	});

	it('shows the sound of a letter after a wrong choice, with its official spelling', async () => {
		asGuest();
		await play([
			{
				kind: 'letterToSound',
				letter: 'Ж',
				choices: [{ letter: 'Ж' }, { letter: 'З' }, { latin: 'x' }, { letter: 'Ш' }]
			}
		]);
		await page.getByRole('button', { name: 'z', exact: true }).click();
		await expect.element(page.getByText(m.feedback.wrong)).toBeVisible();
		expect(textOf('.feedback .answer')).toBe('Жж → « j » (zh)');
		await expect.element(page.getByRole('button', { name: 'j', exact: true })).toBeDisabled();
	});

	it('[AC-63] moves focus to the next question without a ring on its heading', async () => {
		asGuest();
		await play([
			{ kind: 'soundToLetter', letter: 'Ш', choices: ['Ш', 'Щ', 'Ч', 'Ж'] },
			{ kind: 'soundToLetter', letter: 'Ж', choices: ['Ш', 'Щ', 'Ч', 'Ж'] }
		]);
		await expect.element(page.getByText('« ch »')).toBeVisible();
		await userEvent.keyboard('1');
		await expect.element(continueButton()).toBeVisible();
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByText('« j »')).toBeVisible();
		const heading = document.activeElement as HTMLElement;
		expect(heading.textContent).toBe(m.question.soundToLetter);
		expect(getComputedStyle(heading).outlineStyle).toBe('none');
	});

	it('asks a letter for a sound, and counts a missed exam question once', async () => {
		asGuest();
		await play(
			[{ kind: 'soundToLetter', letter: 'Ш', choices: ['Ш', 'Щ', 'Ч', 'Ж'] }, reading('ма')],
			false
		);
		await expect.element(page.getByText('« ch »')).toBeVisible();
		await page.getByRole('button', { name: 'Щщ', exact: true }).click();
		await continueButton().click();
		await expect
			.element(page.getByRole('heading', { name: m.question.readSyllable }))
			.toBeVisible();
		await userEvent.keyboard('ma{Enter}');
		await continueButton().click();
		expect(onfinish).toHaveBeenCalledWith(
			expect.objectContaining({ total: 2, firstTry: 1, missedLetters: ['Ш'] })
		);
	});
});

describe('reading input on a touch screen', () => {
	beforeEach(() => {
		asGuest();
		const matchMedia = window.matchMedia.bind(window);
		vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
			query === '(pointer: coarse)' ? ({ matches: true } as MediaQueryList) : matchMedia(query)
		);
	});

	afterEach(() => vi.restoreAllMocks());

	it('types on the in-app keyboard, never the native one', async () => {
		await play([reading('мама')]);
		const keyboard = page.getByRole('group', { name: m.keyboard.label });
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
		await expect.element(page.getByText(m.question.answerPlaceholder)).toBeVisible();
		for (const key of 'mamx')
			await keyboard.getByRole('button', { name: key, exact: true }).click();
		await keyboard.getByRole('button', { name: m.keyboard.backspace }).click();
		await expect.element(page.getByText('mam', { exact: true })).toBeVisible();
		await keyboard.getByRole('button', { name: 'a', exact: true }).click();
		await page.getByRole('button', { name: m.question.check }).click();
		await expect.element(continueButton()).toBeVisible();
		await expect.element(keyboard).not.toBeInTheDocument();
	});

	it('also takes a hardware keyboard', async () => {
		await play([reading('мама')]);
		await userEvent.keyboard('mamx{Backspace}a{Tab}');
		await expect.element(page.getByText('mama', { exact: true })).toBeVisible();
		await userEvent.keyboard('{Enter}');
		await expect.element(continueButton()).toBeVisible();
	});
});

describe('in English', () => {
	beforeEach(() => asGuest(undefined, { language: 'en' }));

	it('[AC-69] [AC-67] asks, checks and explains in English, with English spellings', async () => {
		await play([
			{
				kind: 'letterToSound',
				letter: 'Ж',
				choices: [{ letter: 'Ж' }, { letter: 'З' }, { latin: 'x' }, { letter: 'Ш' }]
			},
			{ kind: 'soundToLetter', letter: 'Ъ', choices: ['Ъ', 'А', 'Ь', 'О'] },
			reading('живот')
		]);
		await expect
			.element(page.getByRole('heading', { name: 'How do you read this letter?' }))
			.toBeVisible();
		await page.getByRole('button', { name: 'z', exact: true }).click();
		await expect.element(page.getByText('Not quite…')).toBeVisible();
		expect(textOf('.feedback .answer')).toBe('Жж → “zh”');
		await page.getByRole('button', { name: 'Continue' }).click();

		await expect.element(page.getByText('“ă”')).toBeVisible();
		await page.getByRole('button', { name: 'Ъъ', exact: true }).click();
		await page.getByRole('button', { name: 'Continue' }).click();

		await expect.element(page.getByRole('heading', { name: 'Read this word' })).toBeVisible();
		await expect
			.element(page.getByRole('textbox', { name: 'Your reading, in Latin letters' }))
			.toHaveAttribute('lang', 'en');
		await userEvent.keyboard('zhivot{Enter}');
		await expect.element(page.getByRole('button', { name: 'Continue' })).toBeVisible();
		expect(textOf('.meaning')).toBe('Meaning: life');
		expect(document.body.textContent).not.toMatch(/[«»]/);
	});
});
