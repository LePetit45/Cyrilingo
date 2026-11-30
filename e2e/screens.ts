import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LESSONS } from '@cyrilingo/core/content/course.js';
import { newEmail, signUp } from './accounts.js';
import { answerCorrectly, rightAnswer, skipReadAloud, typeAnswer } from './answers.js';
import { createList } from './lists.js';
import { expect } from './test.js';

// Tours of every screen of the app and its main states (SPEC.md › Screens, Four states per
// screen), for the checks that hold on all of them: no horizontal scrolling (AC-61) and enough
// contrast (AC-64). A tour calls `visit` on each screen once it is ready.

export type Visit = (screen: string) => Promise<void>;

const ALL_LESSONS = LESSONS.map(({ id }) => id);

/**
 * Replaces the device's settings and progress, as a returning learner's, the interface in the
 * browser's language (French in the tests) unless another one is given.
 */
async function setProgress(
	page: Page,
	completedLessons: string[],
	examPassed = false,
	language: 'fr' | 'en' | null = null
) {
	await page.evaluate(
		({ progress, language }) => {
			localStorage.setItem(
				'cyrilingo.settings.v1',
				JSON.stringify({ sound: true, soundEffects: true, welcomed: true, language })
			);
			localStorage.setItem('cyrilingo.progress.v1', JSON.stringify(progress));
		},
		{ progress: { completedLessons, examPassed }, language }
	);
}

/** Opens a page and waits for its first heading and its fonts. */
async function open(page: Page, path: string) {
	await page.goto(path);
	await ready(page);
}

async function ready(page: Page) {
	await expect(page.getByRole('heading').first()).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
}

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const feedback = (page: Page) => page.locator('.feedback');
const continueButton = (page: Page) => feedback(page).getByRole('button', { name: 'Continuer' });

/** Answers right until the screen shows a question this prompt starts, or the session ends. */
async function answerUntil(page: Page, prompt: RegExp) {
	const done = page.getByRole('heading', { level: 1, name: /terminée/ });
	for (let i = 0; i < 40; i++) {
		if (await done.isVisible()) return false;
		await skipReadAloud(page);
		if (prompt.test(await page.locator('.prompt').innerText())) return true;
		await answerCorrectly(page);
	}
	return false;
}

/** Every screen a guest sees outside a lesson: the tabs, the forms, the dialogs, the errors. */
export async function guestTour(page: Page, visit: Visit) {
	await open(page, '/');
	await expect(heading(page)).toHaveText(/Bienvenue/);
	await visit('welcome');

	await setProgress(page, []);
	await open(page, '/');
	await visit('path, nothing done');
	await open(page, '/alphabet');
	await expect(page.getByRole('button', { name: /^А,/ })).toBeVisible();
	await visit('alphabet, no letter learned');
	await page.getByRole('button', { name: /^А,/ }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await visit('alphabet, letter card');
	await page.keyboard.press('Escape');
	await open(page, '/review');
	await visit('free review, no lesson done');
	await open(page, '/exam');
	await visit('exam intro');

	await open(page, '/signin');
	await visit('sign in');
	await page.getByLabel('Adresse e-mail').fill('nobody@example.com');
	await page.getByLabel('Mot de passe').fill('not the password');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('alert')).toHaveText('E-mail ou mot de passe incorrect.');
	await visit('sign in, wrong password');
	await open(page, '/signup');
	await visit('sign up');

	await open(page, '/settings');
	await visit('settings, guest');
	await page.getByRole('button', { name: 'Réinitialiser ma progression' }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await visit('settings, reset confirmation');
	await page.keyboard.press('Escape');
	await open(page, '/about');
	await visit('about');
	await open(page, '/lists');
	await visit('lists, guest');

	await open(page, '/lesson/nope');
	await expect(page.getByRole('alert')).toHaveText(/Cette leçon n’existe pas/);
	await visit('unknown lesson');
	await open(page, '/nowhere');
	await visit('unknown page');

	await setProgress(page, ALL_LESSONS);
	await open(page, '/');
	await visit('path, every lesson done');
	await open(page, '/alphabet');
	await visit('alphabet, every letter learned');
	await setProgress(page, ALL_LESSONS, true);
	await open(page, '/');
	await visit('path, exam passed');
}

/** A lesson and its states, the free review, the exam and the diploma, as a guest. */
export async function sessionTour(page: Page, visit: Visit) {
	await page.goto('/');
	await setProgress(page, []);
	await open(page, '/lesson/l1');
	await visit('lesson, discovery card');
	for (let card = 0; card < 3; card++) {
		await page.getByRole('button', { name: /Suivant|Aux questions/ }).click();
	}
	await expect(page.locator('.prompt')).toBeVisible();
	await visit('lesson, question');

	const answer = await rightAnswer(page);
	if (answer.kind === 'choice') {
		await page.locator('.choices').getByRole('button', { name: answer.label, exact: true }).click();
	} else {
		await typeAnswer(page, answer.text);
	}
	await expect(feedback(page)).not.toContainText('Pas tout à fait');
	await visit('lesson, right answer');
	await continueButton(page).click();

	await page.getByRole('button', { name: 'Je ne sais pas' }).click();
	await visit('lesson, « Je ne sais pas »');
	await continueButton(page).click();

	if (await answerUntil(page, /^Comment se lit|^Quelle lettre/)) {
		const right = await rightAnswer(page);
		const choices = page.locator('.choices button');
		// Each choice reads « 1 » (its key), then its label.
		const labels = (await choices.allInnerTexts()).map((text) => text.split('\n').at(-1)?.trim());
		const wrong = labels.findIndex((label) => right.kind === 'choice' && label !== right.label);
		await choices.nth(wrong).click();
		await expect(feedback(page)).toContainText('Pas tout à fait');
		await visit('lesson, wrong choice');
		await continueButton(page).click();
	}
	if (await answerUntil(page, /^Lis/)) {
		await visit('lesson, reading');
		await typeAnswer(page, 'zzz');
		await expect(feedback(page)).toContainText('Pas tout à fait');
		await visit('lesson, wrong reading');
		await continueButton(page).click();
	}
	await answerUntil(page, /^$/);
	await expect(heading(page)).toHaveText(/^Leçon terminée/);
	await visit('lesson summary');

	await open(page, '/');
	await page.goto('/review');
	await expect(page.locator('.prompt')).toBeVisible();
	await visit('free review, question');

	await open(page, '/exam');
	await page.getByRole('button', { name: 'Commencer l’épreuve' }).click();
	for (let i = 0; i < 30; i++) {
		await page.getByRole('button', { name: 'Je ne sais pas' }).click();
		await continueButton(page).click();
	}
	await expect(heading(page)).toHaveText(/^Presque/);
	await visit('exam failed');
	await page.getByRole('button', { name: 'Retenter l’épreuve' }).click();
	for (let i = 0; i < 30; i++) await answerCorrectly(page);
	await expect(heading(page)).toHaveText(/^Épreuve réussie/);
	await visit('exam passed');
	await page.getByRole('button', { name: 'Voir mon diplôme' }).click();
	await expect(page.getByText('Saint-maître absolue du cyrillique')).toBeVisible();
	await visit('diploma');
}

/** The screens of a signed-in learner: path, lists, settings, and their errors. */
export async function signedInTour(page: Page, visit: Visit, browserName: string) {
	await page.goto('/');
	await setProgress(page, []);
	await signUp(page, newEmail(browserName));
	await ready(page);
	await visit('path, signed in');

	await open(page, '/lists');
	await expect(page.getByText('Tu n’as pas encore de liste.')).toBeVisible();
	await visit('lists, none');
	await page.getByRole('button', { name: 'Créer une liste' }).click();
	await expect(page.getByLabel('Nom de la liste')).toBeVisible();
	await visit('lists, new list dialog');
	await page.getByLabel('Nom de la liste').fill('Vide');
	await page.getByRole('button', { name: 'Créer', exact: true }).click();
	const id = await createList(page, 'Animaux', ['котка', 'мама']);
	await open(page, '/lists');
	await expect(page.getByRole('link', { name: /^Animaux/ })).toBeVisible();
	await visit('lists');

	await page.getByRole('link', { name: /^Vide/ }).click();
	await expect(page.getByText('Cette liste est vide.', { exact: false })).toBeVisible();
	await visit('list, empty');
	await open(page, `/list?id=${id}`);
	await expect(page.getByText('котка')).toBeVisible();
	await visit('list, with words');
	await page.getByRole('button', { name: 'Supprimer la liste' }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await visit('list, delete confirmation');
	await page.keyboard.press('Escape');

	await page.goto(`/list/review?id=${id}`);
	await expect(page.locator('.prompt')).toHaveText('Lis ce mot');
	await visit('list review, question');
	await typeAnswer(page, 'zzz');
	await feedback(page).getByRole('button', { name: 'Ajouter à une liste' }).click();
	await expect(page.getByRole('dialog', { name: 'Ajouter à une liste' })).toBeVisible();
	await visit('add to list dialog');
	await page.keyboard.press('Escape');

	await open(page, '/settings');
	await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible();
	await visit('settings, signed in');
	// Once the account is described, a new account has no key: no confirmation is asked.
	await expect(page.getByText('Connexion avec')).toBeVisible();
	await page.getByRole('button', { name: 'Régénérer' }).click();
	await expect(page.locator('#agent-key')).not.toHaveValue('');
	await visit('settings, agent key in clear');
	await open(page, '/settings/password');
	await visit('password');

	await page.route('**/api/word-lists', (route) => route.abort());
	await open(page, '/lists');
	await expect(page.getByRole('alert')).toBeVisible();
	await visit('lists, load failed');
	await page.unroute('**/api/word-lists');

	await page.route('**/api/progress', (route) => route.abort());
	await open(page, '/');
	await expect(page.getByRole('alert')).toContainText('Impossible de synchroniser');
	await visit('path, sync failed');
	await page.unroute('**/api/progress');
}

/**
 * The English interface (SPEC.md › UI › Languages): the settings with the language switch, the
 * path, and a lesson's card, question and wrong answer. Its other screens share these layouts.
 */
export async function englishTour(page: Page, visit: Visit) {
	await page.goto('/');
	await setProgress(page, ALL_LESSONS.slice(0, 8), false, 'en');
	await open(page, '/settings');
	await expect(heading(page)).toHaveText('Settings');
	await visit('settings, English');
	await open(page, '/');
	await visit('path, English');

	await open(page, '/lesson/l9');
	await visit('lesson, discovery card, English');
	for (let card = 0; card < 3; card++) {
		await page.getByRole('button', { name: /Next|On to the questions/ }).click();
	}
	await expect(page.locator('.prompt')).toBeVisible();
	await visit('lesson, question, English');
	await page.getByRole('button', { name: 'I don’t know' }).click();
	await expect(feedback(page)).toContainText('Here is the answer');
	await visit('lesson, « I don’t know », English');
	await setProgress(page, []);
}

/** Every tour, one after the other. */
export async function everyScreen(page: Page, visit: Visit, browserName: string) {
	await guestTour(page, visit);
	await sessionTour(page, visit);
	await englishTour(page, visit);
	await signedInTour(page, visit, browserName);
}

/** Whether the page scrolls sideways. */
export const scrollsSideways = (page: Page) =>
	page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

/**
 * The texts of the page under 4.5:1, as axe-core measures them: its `color-contrast` rule, with
 * the large-text threshold raised from 3:1 to 4.5:1 too (SPEC.md › Contrast, D31).
 */
export async function contrastViolations(page: Page): Promise<string[]> {
	const strict = { normal: { expected: 4.5 }, large: { expected: 4.5 } };
	const results = await new AxeBuilder({ page })
		// Check options are passed to axe.run as they are; the RunOptions type does not list them.
		.options({ checks: { 'color-contrast': { options: { contrastRatio: strict } } } } as never)
		.withRules(['color-contrast'])
		.analyze();
	return results.violations.flatMap((violation) =>
		violation.nodes.map((node) => `${node.target.join(' ')}: ${node.any[0]?.message}`)
	);
}
