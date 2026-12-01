import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { listOf, listServer } from '../testing/component.js';
import AddToListDialog from './AddToListDialog.svelte';

const WORD = 'котка';
const listButton = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });

async function openDialog() {
	const screen = await render(AddToListDialog, { open: true, word: WORD });
	await expect.element(page.getByRole('dialog')).toBeVisible();
	return screen;
}

let lists: ReturnType<typeof listServer>;

beforeEach(() => {
	lists = listServer([
		listOf('a', 'Animaux', [WORD]),
		listOf('b', 'Maison', ['мама']),
		listOf('c', 'Nouvelle liste')
	]);
});

describe('AddToListDialog', () => {
	it('[AC-37] ticks the lists that hold the word; choosing one adds or removes it', async () => {
		await openDialog();
		await expect.element(listButton('Animaux')).toHaveAttribute('aria-pressed', 'true');
		await expect.element(listButton('Animaux')).toHaveTextContent(m.lists.inList);
		await expect.element(listButton('Maison')).toHaveAttribute('aria-pressed', 'false');
		await expect.element(listButton('Maison')).toHaveTextContent(m.lists.wordCount(1));

		await listButton('Maison').click();
		await expect.element(listButton('Maison')).toHaveAttribute('aria-pressed', 'true');
		expect(api.addWordToList).toHaveBeenCalledWith('b', WORD);

		await listButton('Animaux').click();
		await expect.element(listButton('Animaux')).toHaveAttribute('aria-pressed', 'false');
		expect(api.removeWordFromList).toHaveBeenCalledWith('a', WORD);
		expect(lists.map(({ words }) => words.length)).toEqual([0, 2, 0]);
	});

	it('[AC-38] the + button creates a numbered « Nouvelle liste » holding the word, named by typing', async () => {
		await openDialog();
		await page.getByRole('button', { name: m.lists.create }).click();
		const name = page.getByRole('textbox', { name: m.lists.name });
		await expect.element(name).toHaveFocus();
		await expect.element(name).toHaveValue('Nouvelle liste 2');
		expect(lists.at(-1)).toMatchObject({ name: 'Nouvelle liste 2', words: [{ cyrillic: WORD }] });

		// The name is selected: typing replaces it.
		await userEvent.keyboard('Chats{Enter}');
		await expect.element(listButton('Chats')).toHaveFocus();
		expect(api.renameWordList).toHaveBeenCalledWith(lists.at(-1)!.id, 'Chats');
		await expect.element(listButton('Chats')).toHaveAttribute('aria-pressed', 'true');
	});

	it('keeps the name on Escape, or when nothing new was typed', async () => {
		await openDialog();
		await page.getByRole('button', { name: m.lists.create }).click();
		await userEvent.keyboard('Autre{Escape}');
		await expect.element(listButton('Nouvelle liste 2')).toBeVisible();
		await expect.element(page.getByRole('dialog')).toBeVisible();
		expect(api.renameWordList).not.toHaveBeenCalled();
	});

	it('[AC-39] taking the word back out of a list the + button made deletes it', async () => {
		await openDialog();
		await page.getByRole('button', { name: m.lists.create }).click();
		await userEvent.keyboard('{Enter}');
		await listButton('Nouvelle liste 2').click();
		await expect.element(listButton('Nouvelle liste 2')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: m.lists.create })).toHaveFocus();
		expect(api.deleteWordList).toHaveBeenCalled();
		expect(lists.map(({ name }) => name)).toEqual(['Animaux', 'Maison', 'Nouvelle liste']);
	});

	it('says so when the learner has no list yet', async () => {
		lists.splice(0);
		await openDialog();
		await expect.element(page.getByText(m.lists.none)).toBeVisible();
	});

	it('shows a refusal as a sentence, and a failed load with a retry', async () => {
		vi.mocked(api.getWordLists).mockResolvedValueOnce({ ok: false, error: 'network' });
		await openDialog();
		await expect.element(page.getByRole('alert').first()).toHaveTextContent(m.errors.network);
		await page.getByRole('button', { name: m.lists.retry }).click();
		await expect.element(listButton('Maison')).toBeVisible();

		vi.mocked(api.addWordToList).mockResolvedValueOnce({ ok: false, error: 'list_full' });
		await listButton('Maison').click();
		await expect.element(page.getByText(m.errors.list_full)).toBeVisible();
		await expect.element(listButton('Maison')).toHaveAttribute('aria-pressed', 'false');
	});

	it('keeps a list made here when it cannot be deleted', async () => {
		await openDialog();
		await page.getByRole('button', { name: m.lists.create }).click();
		await userEvent.keyboard('{Enter}');
		vi.mocked(api.deleteWordList).mockResolvedValueOnce({ ok: false, error: 'network' });
		await listButton('Nouvelle liste 2').click();
		await expect.element(page.getByText(m.errors.network)).toBeVisible();
		await expect.element(listButton('Nouvelle liste 2')).toBeVisible();
	});

	it('closes with its button', async () => {
		const screen = await openDialog();
		await page.getByRole('button', { name: m.common.close }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await screen.rerender({ open: true });
		await expect.element(page.getByRole('dialog')).toBeVisible();
	});
});
