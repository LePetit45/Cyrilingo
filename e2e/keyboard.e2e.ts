import type { Page } from '@playwright/test';
import { rightAnswer } from './answers.js';
import { skipWelcome } from './storage.js';
import { expect, test } from './test.js';

// The main flow with the keyboard alone (SPEC.md › Keyboard and focus): open the suggested lesson,
// read the cards, answer every question, finish; the focused control always shows its ring.

/** The focused element and what its focus ring looks like; null when nothing has the focus. */
function focused(page: Page) {
	return page.evaluate(() => {
		const element = document.activeElement;
		if (!element || element === document.body) return null;
		// The colour of the focus token, as computed styles write colours.
		const probe = document.createElement('span');
		probe.style.color = 'var(--color-focus)';
		document.body.append(probe);
		const focusColor = getComputedStyle(probe).color;
		probe.remove();
		const style = getComputedStyle(element);
		return {
			name: (element.getAttribute('aria-label') ?? element.textContent ?? '').trim(),
			id: element.id,
			fromCode: element.getAttribute('tabindex') === '-1',
			focusVisible: element.matches(':focus-visible'),
			outline: `${style.outlineStyle} ${parseFloat(style.outlineWidth)}px ${style.outlineColor}`,
			expected: `solid 3px ${focusColor}`
		};
	});
}

/** Checks that the focused control, if any, shows the focus ring; a heading focused from code has none. */
async function expectFocusRing(page: Page) {
	const element = await focused(page);
	if (!element) return;
	if (element.fromCode) {
		expect(element.outline, `no focus ring on « ${element.name} »`).toMatch(/^none /);
		return;
	}
	expect(element.focusVisible, `:focus-visible on « ${element.name} »`).toBe(true);
	expect(element.outline, `focus ring of « ${element.name} »`).toBe(element.expected);
}

/** Presses Tab until the focused element's name matches, checking the ring at every step. */
async function tabTo(page: Page, name: RegExp) {
	for (let step = 0; step < 40; step++) {
		const element = await focused(page);
		if (element && (name.test(element.name) || name.test(`#${element.id}`))) return;
		await page.keyboard.press('Tab');
		await expectFocusRing(page);
	}
	throw new Error(`Tab never reached ${name}`);
}

test('[AC-63] completes lesson 1 with the keyboard alone, the focus ring always visible', async ({
	page
}, testInfo) => {
	test.skip(
		!['chromium', 'firefox'].includes(testInfo.project.name),
		'Desktop keyboards only; Safari moves Tab between form fields unless full keyboard access is on'
	);
	test.setTimeout(120_000);
	await skipWelcome(page);
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cyrilingo');

	await tabTo(page, /Leçon 1(?!\d)/);
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/lesson\/l1$/);

	// The 3 discovery cards: Enter, then Space, on « Suivant », then « Aux questions ! ».
	for (const key of ['Enter', 'Space', 'Enter']) {
		await tabTo(page, /^(Suivant|Aux questions)/);
		await page.keyboard.press(key);
	}

	const done = page.getByRole('heading', { level: 1, name: /^Leçon terminée/ });
	let questions = 0;
	while (!(await done.isVisible())) {
		await expectFocusRing(page);
		const answer = await rightAnswer(page);
		if (answer.kind === 'choice') {
			const labels = await page.locator('.choices button').allInnerTexts();
			const index = labels.findIndex((text) => text.split('\n').at(-1)?.trim() === answer.label);
			expect(index).toBeGreaterThanOrEqual(0);
			await page.keyboard.press(String(index + 1));
		} else {
			await tabTo(page, /^#reading-answer$/);
			await page.keyboard.type(answer.text);
			await page.keyboard.press('Enter');
		}
		const feedback = page.locator('.feedback');
		await expect(feedback).toBeVisible();
		await expect(feedback).not.toContainText('Pas tout à fait');
		// The feedback hands the focus to « Continuer ».
		await expect(feedback.getByRole('button', { name: 'Continuer' })).toBeFocused();
		await expectFocusRing(page);
		await page.keyboard.press(questions % 2 ? 'Space' : 'Enter');
		await expect(feedback).toHaveCount(0);
		questions++;
	}
	expect(questions).toBeGreaterThan(0);

	// The summary takes the focus on its title, then « Continuer » opens the next lesson.
	await expect(done).toBeFocused();
	await expectFocusRing(page);
	await tabTo(page, /^Continuer$/);
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/lesson\/l2$/);
});
