import { goto } from '$app/navigation';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { LESSONS } from '@cyrilingo/core/content/course.js';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { app } from '#lib/ui/state/app.svelte.js';
import { progressSync } from '#lib/ui/state/progress-sync.svelte.js';
import { asGuest, asSignedIn, collapse } from '#lib/ui/testing/component.js';
import HomePage from './+page.svelte';

const lessonLink = (number: number) =>
	page.getByRole('link', { name: new RegExp(`^${m.home.lesson(number)} `) });
const ALL_LESSONS = LESSONS.map(({ id }) => id);

describe('home page', () => {
	it('welcomes a first visit, and opens lesson 1', async () => {
		asGuest(undefined, { welcomed: false });
		await render(HomePage);
		await expect.element(page.getByRole('heading', { name: m.welcome.title })).toBeVisible();
		await page.getByRole('button', { name: m.welcome.start }).click();
		expect(goto).toHaveBeenCalledWith('/lesson/l1');
		expect(app.settings.welcomed).toBe(true);
	});

	it('shows the path: 4 sections, 10 lessons, the suggested one and the exam', async () => {
		// Wide enough for the second column: progress per section and the free review.
		await page.viewport(1300, 900);
		asGuest({ completedLessons: ['l1', 'l3'], examPassed: false });
		await render(HomePage);
		expect(document.querySelectorAll('section.section')).toHaveLength(4);
		await expect.element(lessonLink(1)).toHaveTextContent(m.home.lessonStates.completed);
		await expect.element(lessonLink(2)).toHaveTextContent(m.home.lessonStates.suggested);
		await expect.element(lessonLink(2)).toHaveAttribute('href', '/lesson/l2');
		await expect.element(lessonLink(4)).toHaveTextContent(m.home.lessonStates.notDone);
		await expect.element(page.getByText(collapse(m.home.lettersRead(6, 30)))).toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: new RegExp(m.home.exam) }))
			.toHaveAttribute('href', '/exam');
		await expect
			.element(page.getByRole('link', { name: m.home.review }))
			.toHaveAttribute('href', '/review');
	});

	it('suggests the exam once every lesson is done, and celebrates it once passed', async () => {
		asGuest({ completedLessons: ALL_LESSONS, examPassed: false });
		const screen = await render(HomePage);
		await expect.element(page.getByText(m.home.allDone)).toBeVisible();
		await expect.element(page.getByText(m.home.examHint)).toBeVisible();
		await screen.unmount();

		asGuest({ completedLessons: ALL_LESSONS, examPassed: true });
		await render(HomePage);
		await expect.element(page.getByText(m.home.allDoneAndPassed)).toBeVisible();
		await expect.element(page.getByText(m.home.examPassed)).toBeVisible();
	});

	it('offers the free review only after a completed lesson', async () => {
		await page.viewport(1300, 900);
		asGuest();
		await render(HomePage);
		await expect.element(page.getByText(m.home.freeReviewHint)).toBeVisible();
		await expect.element(page.getByRole('link', { name: m.home.review })).not.toBeInTheDocument();
	});

	it('says when the account progress could not be synced, and retries', async () => {
		asSignedIn();
		vi.mocked(api.getProgress).mockResolvedValueOnce({ ok: false, error: 'network' });
		await progressSync.sync();
		await render(HomePage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.home.syncError);
		await page.getByRole('button', { name: m.home.syncRetry }).click();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
		expect(api.getProgress).toHaveBeenCalledTimes(2);
	});
});
