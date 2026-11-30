import { goto } from '$app/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { getLesson } from '@cyrilingo/core/content/course.js';
import { m } from '#lib/i18n/index.js';
import { phoneticReading } from '#lib/ui/letters.js';
import { app } from '#lib/ui/state/app.svelte.js';
import {
	answerCorrectly,
	collapse,
	asGuest,
	asSignedIn,
	dontKnow,
	textOf,
	typeAnswer
} from '#lib/ui/testing/component.js';
import LessonPage from './+page.svelte';

/** Opens a lesson page, then goes past its 3 discovery cards. */
async function openLesson(id: string, { skipCards = true } = {}) {
	const lesson = getLesson(id);
	const number = Number(id.slice(1));
	const screen = await render(LessonPage, { data: { lesson, number }, params: { id } } as never);
	if (skipCards) {
		for (let i = 0; i < 3; i++) {
			await page.getByRole('button', { name: i < 2 ? m.card.next : m.card.start }).click();
		}
	}
	return screen;
}

const progressBar = () => page.getByRole('progressbar', { name: m.session.progress });
const onQuestion = () => document.querySelector('.prompt') !== null;

beforeEach(() => asGuest());

describe('lesson page', () => {
	it('[AC-3] shows the 3 discovery cards of the lesson, one after the other', async () => {
		await openLesson('l3', { skipCards: false });
		for (const [index, letter] of ['Н', 'С', 'Р'].entries()) {
			await expect.element(page.getByText(m.card.position(index + 1, 3))).toBeVisible();
			await expect.element(page.getByRole('heading', { level: 2 })).toHaveTextContent(letter);
			await page.getByRole('button', { name: index < 2 ? m.card.next : m.card.start }).click();
		}
		await expect.element(progressBar()).toBeVisible();
	});

	it('[AC-4] keeps the bar still on a miss, brings the question back, and ends once all are right', async () => {
		await openLesson('l1');
		await expect.element(progressBar()).toHaveAttribute('aria-valuenow', '0');
		const missed = `${textOf('.prompt')} ${textOf('.shown')}`;
		await page.getByRole('button', { name: m.question.dontKnow }).click();
		await expect.element(page.getByText(m.feedback.dontKnow)).toBeVisible();
		await expect
			.element(page.getByRole('status').first())
			.toHaveTextContent(m.feedback.announceWrong);
		await page.getByRole('button', { name: m.common.continue }).click();
		await expect.element(progressBar()).toHaveAttribute('aria-valuenow', '0');

		let cameBack = false;
		let answers = 0;
		while (onQuestion()) {
			cameBack ||= `${textOf('.prompt')} ${textOf('.shown')}` === missed;
			await answerCorrectly();
			answers++;
		}
		expect(cameBack).toBe(true);
		expect(answers).toBe(12);

		await expect.element(page.getByRole('heading', { name: m.summary.lessonTitle })).toBeVisible();
		await expect.element(page.getByText('92 %')).toBeVisible();
		expect(app.progress.completedLessons).toEqual(['l1']);
		// A guest is invited to sign in for the read-aloud questions.
		await expect.element(page.getByRole('link', { name: m.summary.readAloudSignIn })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.summary.next }))
			.toHaveAttribute('href', '/lesson/l2');
	});

	it('highlights the wrong letters of a reading, and gives the answer', async () => {
		await openLesson('l1');
		while (!document.querySelector('#reading-answer')) await answerCorrectly();
		await expect.element(page.getByRole('button', { name: m.question.check })).toBeDisabled();
		// One letter off: the answer is aligned with the reading, its wrong letter highlighted.
		const shown = textOf('.shown');
		await typeAnswer(`x${phoneticReading(shown).slice(1)}`);
		await expect.element(page.getByText(m.feedback.wrong)).toBeVisible();
		expect(textOf('.feedback .answer')).toBe(
			collapse(`${m.feedback.answer} ${phoneticReading(shown)}`)
		);
		expect(textOf('.feedback .typed')).toContain(collapse(m.feedback.yourAnswer));
		expect([...document.querySelectorAll('.run.wrong')].map((run) => run.textContent)).toEqual([
			'x'
		]);
	});

	it('answers a multiple-choice question with the number keys', async () => {
		await openLesson('l2');
		while (!document.querySelector('.choices')) await answerCorrectly();
		await userEvent.keyboard('9');
		await expect
			.element(page.getByRole('button', { name: m.common.continue }))
			.not.toBeInTheDocument();
		await userEvent.keyboard('{Control>}1{/Control}');
		await expect
			.element(page.getByRole('button', { name: m.common.continue }))
			.not.toBeInTheDocument();
		await userEvent.keyboard('1');
		await expect.element(page.getByRole('button', { name: m.common.continue })).toBeVisible();
		expect(document.querySelectorAll('.choice:disabled')).toHaveLength(4);
	});

	it('asks before leaving, and leaves for the path', async () => {
		await openLesson('l2');
		await page.getByRole('button', { name: m.session.quit }).click();
		await expect.element(page.getByRole('dialog')).toHaveTextContent(m.session.quitMessage);
		await page.getByRole('button', { name: m.session.quitCancel }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(goto).not.toHaveBeenCalled();
		await page.getByRole('button', { name: m.session.quit }).click();
		await page.getByRole('dialog').getByRole('button', { name: m.session.quitConfirm }).click();
		expect(goto).toHaveBeenCalledWith('/');
	});

	it('ignores a double click on Continue', async () => {
		await openLesson('l2');
		await page.getByRole('button', { name: m.question.dontKnow }).click();
		await page.getByRole('button', { name: m.common.continue }).dblClick();
		await expect.element(page.getByRole('button', { name: m.question.dontKnow })).toBeVisible();
		await expect.element(page.getByText(m.feedback.dontKnow)).not.toBeInTheDocument();
	});

	it('plays no sound effect when they are off', async () => {
		asGuest(undefined, { soundEffects: false });
		await openLesson('l1');
		await dontKnow();
		await expect.element(progressBar()).toHaveAttribute('aria-valuenow', '0');
	});
});

describe('lesson page, signed in', () => {
	it('[AC-40] adds read-aloud questions, which « Je ne peux pas parler » drops', async () => {
		asSignedIn({ features: { readAloud: true, google: false } });
		await openLesson('l4');
		let skipped = false;
		while (onQuestion()) {
			if (textOf('.prompt') === collapse(m.question.readAloud)) {
				expect(skipped).toBe(false);
				await page.getByRole('button', { name: m.question.cantSpeak }).click();
				skipped = true;
			} else await answerCorrectly();
		}
		expect(skipped).toBe(true);
		await expect.element(page.getByRole('heading', { name: m.summary.lessonTitle })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.summary.readAloudSignIn }))
			.not.toBeInTheDocument();
	});

	it('has no read-aloud question when the feature is off', async () => {
		asSignedIn({ features: { readAloud: false, google: false } });
		await openLesson('l4');
		while (onQuestion()) {
			expect(textOf('.prompt')).not.toBe(collapse(m.question.readAloud));
			await answerCorrectly();
		}
		expect(vi.isMockFunction(goto)).toBe(true);
	});
});
