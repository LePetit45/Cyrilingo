import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { m } from '#lib/i18n/index.js';
import { asGuest } from '#lib/ui/testing/component.js';
import AlphabetPage from './+page.svelte';

describe('alphabet page', () => {
	it('shows the 30 letters, learned or not', async () => {
		asGuest({ completedLessons: ['l1'], examPassed: false });
		await render(AlphabetPage);
		await expect.element(page.getByText(m.alphabet.learnedCount(3, 30))).toBeVisible();
		expect(document.querySelectorAll('.grid button')).toHaveLength(30);
		await expect
			.element(page.getByRole('button', { name: `А, ${m.alphabet.learned}` }))
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: `Ж, ${m.alphabet.notLearned}` }))
			.toBeVisible();
	});

	it('opens the card of any letter, and closes it', async () => {
		asGuest({ completedLessons: ['l1'], examPassed: false });
		await render(AlphabetPage);
		await page.getByRole('button', { name: `Ж, ${m.alphabet.notLearned}` }).click();
		const card = page.getByRole('dialog', { name: 'Ж' });
		await expect.element(card).toBeVisible();
		await expect.element(card.getByText(m.card.examples)).toBeVisible();
		await expect.element(card.getByText(m.card.standardShape)).toBeVisible();
		await card.getByRole('button', { name: m.common.close }).click();
		await expect.element(card).not.toBeInTheDocument();

		await page.getByRole('button', { name: `А, ${m.alphabet.learned}` }).click();
		await expect
			.element(page.getByRole('dialog', { name: 'А' }))
			.toHaveTextContent(m.alphabet.learned);
	});

	it('shows the combination Ь is taught as', async () => {
		asGuest();
		await render(AlphabetPage);
		await page.getByRole('button', { name: /^Ь,/ }).click();
		await expect.element(page.getByRole('dialog', { name: 'Ь' })).toHaveTextContent('ьо');
	});
});
