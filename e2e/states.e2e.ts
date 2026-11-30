import type { Page } from '@playwright/test';
import { newEmail, PASSWORD, signUp } from './accounts.js';
import { createList } from './lists.js';
import { skipWelcome } from './storage.js';
import { expect, mute, ownClientHeaders, test } from './test.js';

// The four states of every screen that loads something (SPEC.md › Four states per screen):
// loading, empty, error and success, the error being a sentence of the locale file. Requests are
// held to see the loading state, then failed to see the error. These states are the app's logic,
// the same in every browser: desktop Chromium is enough.

test.skip(
	({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
	'The same logic in every browser'
);

const NETWORK_ERROR = 'Impossible de joindre Cyrilingo. Vérifie ta connexion et réessaie.';

/**
 * Holds the requests to this URL until `release` says what to do with them: fail them as a
 * network failure would, or let them through. Later requests get the same answer at once.
 */
async function hold(page: Page, url: string) {
	let release!: (action: 'abort' | 'continue') => void;
	const decided = new Promise<'abort' | 'continue'>((resolve) => (release = resolve));
	await page.route(url, async (route) => {
		if ((await decided) === 'abort') await route.abort('internetdisconnected');
		else await route.continue();
	});
	return {
		release,
		/** Stops holding: the requests go through again. */
		stop: () => page.unroute(url)
	};
}

async function signedUp(page: Page, browserName: string) {
	await skipWelcome(page);
	await signUp(page, newEmail(browserName));
}

test('[AC-62] the path: welcome when nothing is done, syncing badge, sync error with retry, then the path', async ({
	page,
	browserName
}) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Bienvenue/);
	await expect(page.getByRole('button', { name: 'C’est parti' })).toBeVisible();

	await signedUp(page, browserName);
	const progress = await hold(page, '**/api/progress');
	await page.reload();
	await expect(page.getByRole('status').filter({ hasText: 'Synchronisation…' })).toBeAttached();
	// The local path shows meanwhile, lesson 1 suggested.
	await expect(page.getByRole('link', { name: /Leçon 1 .*À faire maintenant/ })).toBeVisible();

	progress.release('abort');
	const alert = page.getByRole('alert');
	await expect(alert).toHaveText(
		/Impossible de synchroniser ta progression\. Elle reste enregistrée sur cet appareil\./
	);
	await progress.stop();
	await alert.getByRole('button', { name: 'Réessayer' }).click();
	await expect(alert).toHaveCount(0);
	await expect(page.getByRole('status').filter({ hasText: 'Synchronisation…' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: /Leçon 1 .*À faire maintenant/ })).toBeVisible();
});

test('[AC-62] the word lists: skeleton, a sentence and a retry on failure, no list yet, then the lists', async ({
	page,
	browserName
}) => {
	await signedUp(page, browserName);
	const lists = await hold(page, '**/api/word-lists');
	await page.goto('/lists');
	await expect(page.getByRole('list', { name: 'Chargement de tes listes…' })).toBeVisible();

	lists.release('abort');
	await expect(page.getByRole('alert')).toHaveText(NETWORK_ERROR);
	await lists.stop();
	await page.getByRole('button', { name: 'Réessayer' }).click();
	await expect(page.getByText('Tu n’as pas encore de liste.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Créer une liste' })).toBeVisible();

	await createList(page, 'Animaux', ['котка']);
	await page.reload();
	await expect(page.getByRole('link', { name: /^Animaux.*1 mot/ })).toBeVisible();
});

test('[AC-62] a list and its review: loading, a sentence on failure, empty, then the words', async ({
	page,
	browserName
}) => {
	await signedUp(page, browserName);
	const empty = await createList(page, 'Vide');
	const full = await createList(page, 'Animaux', ['котка']);

	for (const path of [`/list?id=${empty}`, `/list/review?id=${empty}`]) {
		const lists = await hold(page, '**/api/word-lists');
		await page.goto(path);
		await expect(page.getByRole('status')).toHaveText('Chargement de tes listes…');
		lists.release('abort');
		await expect(page.getByRole('alert')).toHaveText(NETWORK_ERROR);
		await lists.stop();
		await page.getByRole('button', { name: 'Réessayer' }).click();
		await expect(page.getByText(/^Cette liste est vide/)).toBeVisible();
	}

	await page.goto(`/list?id=${full}`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Animaux');
	await expect(page.getByText('котка')).toBeVisible();
	await page.goto(`/list/review?id=${full}`);
	await expect(page.locator('.prompt')).toHaveText('Lis ce mot');
});

test('[AC-62] sign in: an empty form, a busy button, a sentence per failure, then the path', async ({
	page,
	browser,
	browserName
}) => {
	const email = newEmail(browserName);
	const other = await (
		await browser.newContext({ extraHTTPHeaders: ownClientHeaders() })
	).newPage();
	await mute(other);
	await signUp(other, email);
	await other.context().close();

	await skipWelcome(page);
	await page.goto('/signin');
	await expect(page.getByLabel('Adresse e-mail')).toHaveValue('');
	await expect(page.getByLabel('Mot de passe')).toHaveValue('');
	await page.getByLabel('Adresse e-mail').fill(email);
	await page.getByLabel('Mot de passe').fill(PASSWORD);

	const login = await hold(page, '**/api/auth/login');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('button', { name: 'Un instant…' })).toBeDisabled();
	login.release('abort');
	await expect(page.getByRole('alert')).toHaveText(NETWORK_ERROR);
	await login.stop();

	await page.getByLabel('Mot de passe').fill('not the password');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('alert')).toHaveText('E-mail ou mot de passe incorrect.');

	await page.getByLabel('Mot de passe').fill(PASSWORD);
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cyrilingo');
});

test('[AC-62] settings: an invitation for guests, a busy account action, a sentence when it fails', async ({
	page,
	browserName
}) => {
	await skipWelcome(page);
	await page.goto('/settings');
	const account = page.getByRole('region', { name: 'Compte' });
	await expect(account.getByRole('link', { name: 'Se connecter' })).toBeVisible();

	await signUp(page, newEmail(browserName));
	await page.goto('/settings');
	const logout = await hold(page, '**/api/auth/logout');
	await account.getByRole('button', { name: 'Se déconnecter' }).click();
	await expect(account.getByRole('button', { name: 'Un instant…' })).toBeDisabled();
	logout.release('abort');
	await expect(account.getByRole('alert')).toHaveText(NETWORK_ERROR);
	await logout.stop();

	await account.getByRole('button', { name: 'Se déconnecter' }).click();
	await expect(account.getByRole('status')).toHaveText('Déconnexion réussie sur cet appareil.');
	await expect(account.getByRole('link', { name: 'Se connecter' })).toBeVisible();
});

test('[AC-62] lessons and the alphabet: a spinner while the Cyrillic font loads, then the letters', async ({
	page
}) => {
	await skipWelcome(page);
	for (const path of ['/lesson/l1', '/alphabet']) {
		// A new page load, with the Cyrillic subset of Sofia Sans held back.
		const font = await hold(page, '**/sofia-sans-cyrillic-*.woff2');
		await page.goto(path);
		await expect(page.getByRole('status').filter({ hasText: 'Chargement…' })).toBeVisible();
		await expect(page.getByRole('button', { name: /^А,|^Suivant/ })).toHaveCount(0);
		font.release('continue');
		await expect(page.getByRole('status').filter({ hasText: 'Chargement…' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: /^А,|^Suivant/ })).toBeVisible();
		await font.stop();
	}
});

test('[AC-62] the empty states of the alphabet and the free review', async ({ page }) => {
	await skipWelcome(page);
	await page.goto('/alphabet');
	await expect(page.getByText('Aucune lettre apprise pour l’instant.')).toBeVisible();
	await page.goto('/review');
	await expect(page.getByText('Termine au moins une leçon pour pouvoir réviser.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Retour au parcours' })).toBeVisible();
});

test('[AC-62] an unknown lesson or page says so in a sentence, with a way back to the path', async ({
	page
}) => {
	await skipWelcome(page);
	await page.goto('/lesson/nope');
	await expect(page.getByRole('alert')).toHaveText(
		'Cette leçon n’existe pas. Choisis-en une sur le parcours.'
	);
	await page.goto('/nowhere');
	await expect(page.getByRole('alert')).toHaveText(
		'Cette page n’existe pas. Vérifie l’adresse, ou reviens au parcours.'
	);
	await page.getByRole('link', { name: 'Retour au parcours' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cyrilingo');
});
