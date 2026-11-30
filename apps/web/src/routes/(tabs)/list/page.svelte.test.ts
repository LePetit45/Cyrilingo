import { goto } from '$app/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { asGuest, asSignedIn, at, listOf, listServer } from '#lib/ui/testing/component.js';
import ListPage from './+page.svelte';

let lists: ReturnType<typeof listServer>;

beforeEach(() => {
	asSignedIn();
	at('/list?id=a');
	lists = listServer([listOf('a', 'Animaux', ['котка', 'куче']), listOf('b', 'Vide')]);
});

describe('list page', () => {
	it('invites a guest to sign in', async () => {
		asGuest();
		await render(ListPage);
		await expect.element(page.getByText(m.lists.guestInvite)).toBeVisible();
		expect(api.getWordLists).not.toHaveBeenCalled();
	});

	it('shows the words of the list, with their meaning, and the review link', async () => {
		await render(ListPage);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Animaux');
		await expect.element(page.getByText('2 mots')).toBeVisible();
		await expect.element(page.getByText('chat')).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.lists.review }))
			.toHaveAttribute('href', '/list/review?id=a');
	});

	it('says when the list is empty, or does not exist', async () => {
		at('/list?id=b');
		const screen = await render(ListPage);
		await expect.element(page.getByText(m.lists.emptyList)).toBeVisible();
		await expect.element(page.getByRole('link', { name: m.lists.review })).not.toBeInTheDocument();
		await screen.unmount();

		at('/list?id=gone');
		const gone = await render(ListPage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.lists.notFound);
		await gone.unmount();

		at('/list');
		await render(ListPage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.lists.notFound);
	});

	it('shows a failed load, with a retry', async () => {
		vi.mocked(api.getWordLists).mockResolvedValueOnce({ ok: false, error: 'unknown' });
		await render(ListPage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.unknown);
		await page.getByRole('button', { name: m.lists.retry }).click();
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Animaux');
	});

	it('removes a word', async () => {
		await render(ListPage);
		await page.getByRole('button', { name: m.lists.removeWord('куче') }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent(m.lists.wordRemoved('куче'));
		await expect.element(page.getByText('1 mot', { exact: true })).toBeVisible();
		expect(lists[0].words.map(({ cyrillic }) => cyrillic)).toEqual(['котка']);
	});

	it('renames the list, showing a refusal', async () => {
		await render(ListPage);
		await page.getByRole('button', { name: m.lists.rename }).click();
		const name = page.getByRole('textbox', { name: m.lists.name });
		await expect.element(name).toHaveValue('Animaux');
		vi.mocked(api.renameWordList).mockResolvedValueOnce({ ok: false, error: 'invalid_list_name' });
		await name.fill('Bêtes');
		await page.getByRole('button', { name: m.lists.save }).click();
		await expect.element(page.getByText(m.errors.invalid_list_name)).toBeVisible();
		await page.getByRole('button', { name: m.lists.save }).click();
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Bêtes');
		await expect.element(page.getByRole('status')).toHaveTextContent(m.lists.renamed);
	});

	it('deletes the list after confirmation, then goes back to the lists', async () => {
		await render(ListPage);
		await page.getByRole('button', { name: m.lists.delete }).click();
		await expect
			.element(page.getByRole('dialog'))
			.toHaveTextContent(m.lists.deleteMessage('Animaux'));
		await page.getByRole('dialog').getByRole('button', { name: m.lists.deleteConfirm }).click();
		await expect.poll(() => vi.mocked(goto).mock.calls).toEqual([['/lists']]);
		expect(lists.map(({ id }) => id)).toEqual(['b']);
	});

	it('shows a refused deletion as a sentence', async () => {
		vi.mocked(api.deleteWordList).mockResolvedValueOnce({ ok: false, error: 'network' });
		await render(ListPage);
		await page.getByRole('button', { name: m.lists.delete }).click();
		await page.getByRole('dialog').getByRole('button', { name: m.lists.deleteConfirm }).click();
		await expect.element(page.getByText(m.errors.network)).toBeVisible();
		expect(goto).not.toHaveBeenCalled();
	});
});
