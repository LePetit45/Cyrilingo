import type { Page } from '@playwright/test';
import { expect } from './test.js';

// Word lists made and read through the API, as the signed-in learner of a page.

/** The API refuses changes from another origin (AC-21): the app's own, as Playwright serves it. */
const ORIGIN = 'http://localhost:4173';

export interface ApiList {
	id: string;
	name: string;
	words: { cyrillic: string }[];
}

/** Creates a list with these words through the API, as the signed-in learner of the page. */
export async function createList(page: Page, name: string, words: string[] = []): Promise<string> {
	const created = await page.request.post('/api/word-lists', {
		data: { name },
		headers: { Origin: ORIGIN }
	});
	expect(created.status()).toBe(201);
	const { id } = (await created.json()) as ApiList;
	for (const word of words) {
		const added = await page.request.post(`/api/word-lists/${id}/words`, {
			data: { word },
			headers: { Origin: ORIGIN }
		});
		expect(added.status()).toBe(201);
	}
	return id;
}

export async function apiLists(page: Page): Promise<ApiList[]> {
	return (await page.request
		.get('/api/word-lists')
		.then((response) => response.json())) as ApiList[];
}
