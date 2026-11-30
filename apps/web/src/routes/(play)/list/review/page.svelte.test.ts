import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import {
	answerCorrectly,
	asGuest,
	asSignedIn,
	at,
	listOf,
	listServer
} from '#lib/ui/testing/component.js';
import ListReviewPage from './+page.svelte';

const onQuestion = () => document.querySelector('.prompt') !== null;

beforeEach(() => {
	asSignedIn();
	at('/list/review?id=a');
	listServer([listOf('a', 'Animaux', ['котка', 'мама', 'куче']), listOf('b', 'Vide')]);
});

describe('list review page', () => {
	it('[AC-34] asks a reading question on each word of the list, then offers another round', async () => {
		await render(ListReviewPage);
		await expect.element(page.getByRole('heading', { name: /Lis ce mot/ })).toBeVisible();
		const asked: string[] = [];
		while (onQuestion()) {
			asked.push(document.querySelector('.shown')!.textContent!.trim());
			await answerCorrectly();
		}
		expect(asked.sort()).toEqual(['котка', 'куче', 'мама']);
		await expect.element(page.getByRole('heading', { name: m.summary.reviewTitle })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.summary.next }))
			.toHaveAttribute('href', '/list?id=a');

		await page.getByRole('button', { name: m.summary.replay }).click();
		await expect.element(page.getByRole('heading', { name: /Lis ce mot/ })).toBeVisible();
	});

	it('[AC-34] cannot review an empty list', async () => {
		at('/list/review?id=b');
		await render(ListReviewPage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.lists.reviewEmpty);
		await expect
			.element(page.getByRole('link', { name: m.lists.back }))
			.toHaveAttribute('href', '/list?id=b');
	});

	it('says when the list does not exist, or could not be loaded', async () => {
		at('/list/review?id=gone');
		const screen = await render(ListReviewPage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.lists.notFound);
		await expect
			.element(page.getByRole('link', { name: m.lists.back }))
			.toHaveAttribute('href', '/lists');
		await screen.unmount();

		at('/list/review?id=a');
		vi.mocked(api.getWordLists).mockResolvedValueOnce({ ok: false, error: 'network' });
		await render(ListReviewPage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.network);
		await page.getByRole('button', { name: m.lists.retry }).click();
		await expect.element(page.getByRole('heading', { name: /Lis ce mot/ })).toBeVisible();
	});

	it('invites a guest to sign in', async () => {
		asGuest();
		await render(ListReviewPage);
		await expect.element(page.getByText(m.lists.guestInvite)).toBeVisible();
		expect(api.getWordLists).not.toHaveBeenCalled();
	});
});
