import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { asGuest, asSignedIn, listOf, listServer } from '#lib/ui/testing/component.js';
import ListsPage from './+page.svelte';

beforeEach(() => asSignedIn());

describe('lists page', () => {
	it('[AC-75] invites a guest to sign in, and asks nothing of the API', async () => {
		asGuest();
		await render(ListsPage);
		await expect.element(page.getByText(m.lists.guestInvite)).toBeVisible();
		await expect.element(page.getByRole('link', { name: m.lists.signIn })).toBeVisible();
		expect(api.getWordLists).not.toHaveBeenCalled();
	});

	it('[AC-76] shows the account lists with their number of words', async () => {
		listServer([listOf('a', 'Animaux', ['котка', 'куче']), listOf('b', 'Maison', ['мама'])]);
		await render(ListsPage);
		await expect.element(page.getByRole('link', { name: /Animaux/ })).toHaveTextContent('2 mots');
		await expect
			.element(page.getByRole('link', { name: /Maison/ }))
			.toHaveAttribute('href', '/list?id=b');
	});

	it('shows the loading, empty and error states', async () => {
		let answer: (value: Awaited<ReturnType<typeof api.getWordLists>>) => void = () => {};
		vi.mocked(api.getWordLists).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
		await render(ListsPage);
		await expect.element(page.getByRole('list', { name: m.lists.loading })).toBeVisible();
		answer({ ok: false, error: 'network' });
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.network);
		listServer([]);
		await page.getByRole('button', { name: m.lists.retry }).click();
		await expect.element(page.getByText(m.lists.none)).toBeVisible();
	});

	it('creates a list, and shows a refusal in the dialog', async () => {
		const lists = listServer([]);
		await render(ListsPage);
		await page.getByRole('button', { name: m.lists.create }).click();
		const dialog = page.getByRole('dialog');
		await expect.element(dialog.getByRole('button', { name: m.lists.createSubmit })).toBeDisabled();

		vi.mocked(api.createWordList).mockResolvedValueOnce({
			ok: false,
			error: 'list_limit_reached'
		});
		await dialog.getByRole('textbox', { name: m.lists.name }).fill('Animaux');
		await userEvent.keyboard('{Enter}');
		await expect.element(dialog.getByRole('alert')).toHaveTextContent(m.errors.list_limit_reached);

		await dialog.getByRole('button', { name: m.lists.createSubmit }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(page.getByRole('status')).toHaveTextContent(m.lists.created('Animaux'));
		await expect.element(page.getByRole('link', { name: /Animaux/ })).toBeVisible();
		expect(lists.map(({ name }) => name)).toEqual(['Animaux']);
	});

	it('cancels the creation', async () => {
		listServer([]);
		await render(ListsPage);
		await page.getByRole('button', { name: m.lists.create }).click();
		await page.getByRole('button', { name: m.common.cancel }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(api.createWordList).not.toHaveBeenCalled();
	});
});
