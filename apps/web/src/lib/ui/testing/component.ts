// Helpers for the component tests, which run in the browser (vitest.components.config.ts). Test
// code only.
import { page as appPage } from '$app/state';
import { expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { BULGARIAN_ALPHABET, type BulgarianLetter } from '@cyrilingo/core/alphabet.js';
import { LETTERS } from '@cyrilingo/core/content/letters.js';
import { EMPTY_PROGRESS, type Progress, type Settings } from '@cyrilingo/core/progress.js';
import { lettersIn } from '@cyrilingo/core/reading.js';
import { api, type Account, type WordList } from '#lib/api/client.js';
import { ACCOUNT, ok, wordList } from '#lib/api/testing.js';
import { content, currentLocale, m } from '#lib/i18n/index.js';
import { account } from '../state/account.svelte.js';
import { app } from '../state/app.svelte.js';

/** Sets the URL the page sees (`page.url` of `$app/state`). */
export function at(path: string) {
	(appPage as unknown as { url: URL }).url = new URL(path, 'http://localhost');
}

/**
 * A returning guest, past the welcome screen, with this progress. The interface follows the
 * browser's language (French: vitest.components.config.ts) unless the settings say otherwise.
 */
export function asGuest(progress: Progress = EMPTY_PROGRESS, settings: Partial<Settings> = {}) {
	account.email = null;
	account.details = null;
	app.replaceProgress(progress);
	app.updateSettings({
		sound: true,
		soundEffects: true,
		welcomed: true,
		language: null,
		...settings
	});
}

/** A signed-in learner whose account the API already described. */
export function asSignedIn(details: Partial<Account> = {}, progress: Progress = EMPTY_PROGRESS) {
	asGuest(progress);
	account.email = ACCOUNT.email;
	account.details = { ...ACCOUNT, ...details };
}

/** A text with its spaces, no-break ones included, collapsed. */
export const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The text of the first element matching a selector, spaces collapsed. */
export function textOf(selector: string): string {
	return collapse(document.querySelector(selector)?.textContent ?? '');
}

function letterShown(glyphs: string): BulgarianLetter {
	const combination = BULGARIAN_ALPHABET.find((letter) => LETTERS[letter].taughtAs === glyphs);
	return combination ?? (glyphs[0].toLocaleUpperCase('bg') as BulgarianLetter);
}

const glyphOf = (letter: BulgarianLetter) =>
	LETTERS[letter].taughtAs ?? `${letter}${letter.toLocaleLowerCase('bg')}`;

/** Types a reading answer in the text field and confirms with Enter. */
export async function typeAnswer(answer: string) {
	const field = page.getByRole('textbox', { name: m.question.answerLabel });
	await field.fill(answer);
	await userEvent.keyboard('{Enter}');
}

/** The answer of the question on screen, as a learner who knows every letter gives it. */
export async function giveRightAnswer() {
	await questionShown();
	const prompt = textOf('.prompt');
	const shown = textOf('.shown');
	const choose = (label: string) => page.getByRole('button', { name: label, exact: true }).click();
	if (prompt === collapse(m.question.letterToSound)) {
		await choose(content.letters[letterShown(shown)].phonetic);
	} else if (prompt === collapse(m.question.soundToLetter)) {
		const sound = shown.replace(/[«»“”\s]/g, '');
		const letter = BULGARIAN_ALPHABET.find((each) => content.letters[each].phonetic === sound)!;
		await choose(glyphOf(letter));
	} else {
		// Spelled the way of the interface language: « j » for Ж in French, « zh » in English.
		await typeAnswer(
			lettersIn(shown)
				.map((letter) => LETTERS[letter].spellings[currentLocale()][0])
				.join('')
		);
	}
}

/** Answers the question on screen correctly, then continues. */
export async function answerCorrectly() {
	await giveRightAnswer();
	await expect.element(page.getByText(m.feedback.wrong)).not.toBeInTheDocument();
	await page.getByRole('button', { name: m.common.continue }).click();
	await questionShown();
}

/** Answers « Je ne sais pas », then continues. */
export async function dontKnow() {
	await page.getByRole('button', { name: m.question.dontKnow }).click();
	await page.getByRole('button', { name: m.common.continue }).click();
	await questionShown();
}

/**
 * Makes the mocked API keep word lists like the server: each call reads or changes `lists`, which
 * the test can inspect. Returns that array.
 */
export function listServer(lists: WordList[] = []): WordList[] {
	let next = lists.length;
	const find = (id: string) => lists.find((list) => list.id === id);
	const notFound = { ok: false, error: 'not_found' } as const;
	const update = (id: string, change: (list: WordList) => WordList) => {
		const list = find(id);
		if (!list) return notFound;
		const changed = change(list);
		lists.splice(lists.indexOf(list), 1, changed);
		return ok(changed);
	};
	vi.mocked(api.getWordLists).mockImplementation(async () =>
		ok(lists.map((list) => ({ ...list })))
	);
	vi.mocked(api.createWordList).mockImplementation(async (name) => {
		const list = wordList({ id: `list-${++next}`, name });
		lists.push(list);
		return ok(list);
	});
	vi.mocked(api.renameWordList).mockImplementation(async (id, name) =>
		update(id, (list) => ({ ...list, name }))
	);
	vi.mocked(api.deleteWordList).mockImplementation(async (id) => {
		const list = find(id);
		if (!list) return notFound;
		lists.splice(lists.indexOf(list), 1);
		return ok(undefined);
	});
	vi.mocked(api.addWordToList).mockImplementation(async (id, word) =>
		update(id, (list) => ({ ...list, words: [...list.words, { cyrillic: word, latin: word }] }))
	);
	vi.mocked(api.removeWordFromList).mockImplementation(async (id, word) =>
		update(id, (list) => ({
			...list,
			words: list.words.filter(({ cyrillic }) => cyrillic !== word)
		}))
	);
	return lists;
}

/** A word list holding these words. */
export const listOf = (id: string, name: string, words: string[] = []) =>
	wordList({ id, name, words: words.map((word) => ({ cyrillic: word, latin: word })) });

/** Waits for the feedback of the previous answer to be gone: a question, or the end, is shown. */
export async function questionShown() {
	await expect.poll(() => document.querySelector('.feedback')).toBeNull();
}
