import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { getLesson } from '@cyrilingo/core/content/course.js';
import { m } from '#lib/i18n/index.js';
import { app } from '#lib/ui/state/app.svelte.js';
import { answerCorrectly, asGuest, dontKnow } from '#lib/ui/testing/component.js';
import ReviewPage from './+page.svelte';

const onQuestion = () => document.querySelector('.prompt') !== null;

describe('free review page', () => {
	it('needs a completed lesson', async () => {
		asGuest();
		await render(ReviewPage);
		await expect.element(page.getByText(m.review.empty)).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.review.backHome }))
			.toHaveAttribute('href', '/');
	});

	it('[AC-7] asks 12 questions on letters of completed lessons, saves nothing, and starts over', async () => {
		const progress = { completedLessons: ['l1', 'l2'], examPassed: false };
		asGuest(progress);
		await render(ReviewPage);
		await expect.element(page.getByRole('progressbar')).toBeVisible();
		await dontKnow();
		let answers = 0;
		while (onQuestion()) {
			await answerCorrectly();
			answers++;
		}
		expect(answers).toBe(12);
		await expect.element(page.getByRole('heading', { name: m.summary.reviewTitle })).toBeVisible();
		await expect.element(page.getByText('92 %')).toBeVisible();
		await expect.element(page.getByText(m.summary.missed)).toBeVisible();
		const known = [...getLesson('l1').letters, ...getLesson('l2').letters];
		for (const chip of document.querySelectorAll('.missed li')) {
			expect(known).toContain(chip.textContent!.trim()[0]);
		}
		expect(app.progress).toEqual(progress);

		await page.getByRole('button', { name: m.summary.replay }).click();
		await expect.element(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
	});
});
