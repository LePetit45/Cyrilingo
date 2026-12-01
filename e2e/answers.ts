import { expect, type Page } from '@playwright/test';
import { BULGARIAN_ALPHABET, type BulgarianLetter } from '@cyrilingo/core/alphabet.js';
import { LETTERS } from '@cyrilingo/core/content/letters.js';
import { lettersIn } from '@cyrilingo/core/reading.js';
import { getLearningContent } from '@cyrilingo/core/content/i18n/index.js';
import type { Locale } from '@cyrilingo/core/locale.js';

// Answers questions the way a learner who knows every letter would, reading the screen, in the
// interface language (French unless told otherwise).

/** The interface text these helpers read or click, per language. */
const UI = {
	fr: {
		answerLabel: 'Ta lecture, en lettres latines',
		keyboard: 'Clavier',
		check: 'Vérifier',
		readAloud: 'Lis ce mot à voix haute',
		cantSpeak: 'Je ne peux pas parler',
		letterToSound: 'Comment se lit cette lettre ?',
		soundToLetter: 'Quelle lettre fait ce son ?',
		wrong: 'Pas tout à fait',
		continue: 'Continuer'
	},
	en: {
		answerLabel: 'Your reading, in Latin letters',
		keyboard: 'Keyboard',
		check: 'Check',
		readAloud: 'Read this word aloud',
		cantSpeak: 'I can’t speak now',
		letterToSound: 'How do you read this letter?',
		soundToLetter: 'Which letter makes this sound?',
		wrong: 'Not quite',
		continue: 'Continue'
	}
} satisfies Record<Locale, Record<string, string>>;

function letterShown(glyphs: string): BulgarianLetter {
	const combination = BULGARIAN_ALPHABET.find((letter) => LETTERS[letter].taughtAs === glyphs);
	return combination ?? (glyphs[0].toLocaleUpperCase('bg') as BulgarianLetter);
}

function letterWithSound(sound: string, locale: Locale): BulgarianLetter {
	const { letters } = getLearningContent(locale);
	return BULGARIAN_ALPHABET.find((letter) => letters[letter].phonetic === sound)!;
}

function glyphOf(letter: BulgarianLetter): string {
	return LETTERS[letter].taughtAs ?? `${letter}${letter.toLocaleLowerCase('bg')}`;
}

/** Picks the choice with this label (the key hint is hidden from its accessible name). */
async function chooseByLabel(page: Page, label: string) {
	await page.locator('.choices').getByRole('button', { name: label, exact: true }).click();
}

/** Types an answer, on the in-app keyboard on touch devices, in the text field otherwise. */
export async function typeAnswer(page: Page, answer: string, locale: Locale = 'fr') {
	const field = page.getByRole('textbox', { name: UI[locale].answerLabel });
	const keyboard = page.getByRole('group', { name: UI[locale].keyboard });
	await field.or(keyboard).waitFor();
	if (await field.count()) {
		await field.fill(answer);
		await field.press('Enter');
		return;
	}
	for (const key of answer) await keyboard.getByRole('button', { name: key, exact: true }).click();
	await page.getByRole('button', { name: UI[locale].check }).click();
}

/** The prompt of a read-aloud question, asked in the lessons of a signed-in learner. */
export const READ_ALOUD_PROMPT = UI.fr.readAloud;

/**
 * Skips the read-aloud question on screen, if any, with « Je ne peux pas parler »: that drops the
 * other read-aloud questions of the lesson too.
 */
export async function skipReadAloud(page: Page, locale: Locale = 'fr') {
	await expect(page.locator('.feedback')).toHaveCount(0);
	const prompt = page.locator('.prompt');
	const readAloud = UI[locale].readAloud;
	if ((await prompt.count()) && (await prompt.innerText()) === readAloud) {
		await page.getByRole('button', { name: UI[locale].cantSpeak }).click();
		await expect(prompt.filter({ hasText: readAloud })).toHaveCount(0);
	}
}

/**
 * The right answer to the question on screen, read from it: the label of a choice, or the
 * Latin letters of a reading. Waits for the previous feedback to be gone first.
 */
export async function rightAnswer(
	page: Page,
	locale: Locale = 'fr'
): Promise<{ kind: 'choice'; label: string } | { kind: 'reading'; text: string }> {
	const ui = UI[locale];
	await expect(page.locator('.feedback')).toHaveCount(0);
	const prompt = (await page.locator('.prompt').innerText()).replace(/\s+/g, ' ');
	if (prompt === ui.letterToSound) {
		const letter = letterShown(await page.locator('.shown').innerText());
		return { kind: 'choice', label: getLearningContent(locale).letters[letter].phonetic };
	}
	if (prompt === ui.soundToLetter) {
		const sound = (await page.locator('.shown').innerText()).replace(/[«»“”\s]/g, '');
		return { kind: 'choice', label: glyphOf(letterWithSound(sound, locale)) };
	}
	// Spelled the way of the interface language: « j » for Ж in French, « zh » in English.
	const reading = (await page.locator('.shown').innerText()).trim();
	return {
		kind: 'reading',
		text: lettersIn(reading)
			.map((letter) => LETTERS[letter].spellings[locale][0])
			.join('')
	};
}

/**
 * Answers the current question correctly, then continues. Unless told otherwise, read-aloud
 * questions are skipped on the way, before and after, so one call answers one regular question
 * whether the learner is signed in or not.
 */
export async function answerCorrectly(
	page: Page,
	{ readAloud = 'skip', locale = 'fr' }: { readAloud?: 'skip' | 'keep'; locale?: Locale } = {}
) {
	const ui = UI[locale];
	if (readAloud === 'skip') await skipReadAloud(page, locale);
	const answer = await rightAnswer(page, locale);
	if (answer.kind === 'choice') await chooseByLabel(page, answer.label);
	else await typeAnswer(page, answer.text, locale);
	const feedback = page.locator('.feedback');
	await expect(feedback).not.toContainText(ui.wrong);
	await feedback.getByRole('button', { name: ui.continue }).click();
	if (readAloud === 'skip') await skipReadAloud(page, locale);
}
