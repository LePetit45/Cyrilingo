import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { BULGARIAN_ALPHABET } from '@cyrilingo/core/alphabet.js';
import { m } from '#lib/i18n/index.js';
import { app } from '#lib/ui/state/app.svelte.js';
import { answerCorrectly, asGuest, collapse, dontKnow, textOf } from '#lib/ui/testing/component.js';
import ExamPage from './+page.svelte';

/** Starts the exam, misses `wrong` questions, answers the others; returns the questions seen. */
async function takeExam(wrong: number) {
	await page.getByRole('button', { name: m.exam.start }).click();
	const seen: string[] = [];
	for (let i = 0; i < BULGARIAN_ALPHABET.length; i++) {
		seen.push(`${textOf('.prompt')} ${textOf('.shown')}`);
		if (i < wrong) await dontKnow();
		else await answerCorrectly();
	}
	return seen;
}

beforeEach(() => asGuest());

describe('exam page', () => {
	it('[AC-6] asks 30 questions, repeats no missed one, and is passed at 90 %', async () => {
		await render(ExamPage);
		await expect.element(page.getByRole('heading', { name: m.exam.title })).toBeVisible();
		expect(textOf('.stats')).toBe(collapse(`${m.exam.questions} 30 ${m.exam.toPass} 27`));

		const seen = await takeExam(3);
		expect(new Set(seen).size).toBe(30);
		await expect.element(page.getByRole('heading', { name: m.exam.passedTitle })).toBeVisible();
		await expect.element(page.getByText('27/30')).toBeVisible();
		await expect.element(page.getByText(m.summary.missed)).toBeVisible();
		expect(app.progress.examPassed).toBe(true);

		await page.getByRole('button', { name: m.exam.seeDiploma }).click();
		await expect.element(page.getByText(m.diploma.title)).toBeVisible();
		await expect.element(page.getByText(m.diploma.defaultName, { exact: true })).toBeVisible();
		await page.getByRole('textbox', { name: m.diploma.nameLabel }).fill('Alex');
		await expect.element(page.getByText('Alex', { exact: true })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.diploma.backHome }))
			.toHaveAttribute('href', '/');
	});

	it('[AC-6] fails below 90 %, and can be taken again', async () => {
		await render(ExamPage);
		await takeExam(4);
		await expect.element(page.getByRole('heading', { name: m.exam.failedTitle })).toBeVisible();
		await expect.element(page.getByText('26/30')).toBeVisible();
		await expect.element(page.getByText(m.exam.failedHint)).toBeVisible();
		expect(app.progress.examPassed).toBe(false);
		await expect
			.element(page.getByRole('link', { name: m.exam.backHome }))
			.toHaveAttribute('href', '/');

		await page.getByRole('button', { name: m.exam.retry }).click();
		await expect.element(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
	});

	it('shows a perfect score without missed letters', async () => {
		asGuest(undefined, { soundEffects: false });
		await render(ExamPage);
		await takeExam(0);
		await expect.element(page.getByText('30/30')).toBeVisible();
		await expect.element(page.getByText(m.summary.missed)).not.toBeInTheDocument();
	});
});
