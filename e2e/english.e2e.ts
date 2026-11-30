import { expect, test } from './test.js';
import { answerCorrectly, typeAnswer } from './answers.js';
import { skipWelcome } from './storage.js';

// The English interface (SPEC.md › UI › Languages). Other tests run with a French browser.

test.describe('language switch', () => {
	test.beforeEach(async ({ page }) => {
		await skipWelcome(page, { completedLessons: ['l1'], examPassed: false });
	});

	test('[AC-65] switching to English in the settings changes the interface at once and survives a reload', async ({
		page
	}) => {
		await page.goto('/settings');
		const languages = page.getByRole('radiogroup', { name: 'Langue' });
		await expect(languages.getByRole('radio', { name: 'Français' })).toBeChecked();

		await page.getByRole('radio', { name: 'English' }).check();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
		await expect(page).toHaveTitle('Settings · Cyrilingo');

		await page.reload();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
		await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
		await page.getByRole('link', { name: 'Path' }).first().click();
		await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText('The allies');
		await expect(page.getByRole('link', { name: /Lesson 1 .*Completed/ })).toBeVisible();
		// Bulgarian text keeps its own language.
		await expect(page.locator('.letters[lang="bg"]').first()).toHaveText('А Т М');

		await page.goto('/settings');
		await page.getByRole('radio', { name: 'Français' }).check();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Réglages');
		await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
	});
});

test.describe('English browser', () => {
	test.use({ locale: 'en-GB' });

	test('[AC-66] opens in English when the browser asks for it', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Cyrilingo!');
		await page.getByRole('button', { name: 'Let’s go!' }).click();
		await expect(page).toHaveURL(/\/lesson\/l1$/);
	});
});

test.describe('browser in an unsupported language', () => {
	test.use({ locale: 'de-DE' });

	test('[AC-66] opens in French', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Bienvenue sur Cyrilingo/);
	});
});

test.describe('lesson in English', () => {
	test.use({ locale: 'en-US' });

	test.beforeEach(async ({ page }) => {
		await skipWelcome(page, {
			completedLessons: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'],
			examPassed: false
		});
	});

	test('[AC-69] [AC-67] plays lesson 9 from start to finish in English, with English spellings', async ({
		page
	}) => {
		await page.goto('/lesson/l9');

		// Discovery cards: the official transliteration is the English phonetic one.
		const card = page.locator('article.card');
		await expect(card.getByRole('heading', { level: 2 })).toContainText('Ш');
		await expect(card).toContainText('“sh”');
		await expect(card).toContainText('“sh” as in “ship”.');
		await expect(card).not.toContainText('official');
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(card).toContainText('“zh”');
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(card).toContainText('“sht”');
		await expect(card).toContainText('In Russian, this letter reads “shch”.');
		await page.getByRole('button', { name: 'On to the questions!' }).click();

		// « I don't know » shows the answer in English; the question comes back later.
		await page.getByRole('button', { name: 'I don’t know' }).click();
		await expect(page.locator('.feedback')).toContainText('Here is the answer');
		await page.getByRole('button', { name: 'Continue' }).click();

		// Every question answered right with English spellings (« zh », « sh », « sht », « ă »…).
		const summary = page.getByRole('heading', { level: 1, name: 'Lesson complete!' });
		for (let i = 0; i < 20 && !(await summary.isVisible()); i++) {
			await answerCorrectly(page, { locale: 'en' });
		}
		await expect(summary).toBeVisible();
		await expect(page.getByText('First try')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
		await expect(page.locator('body')).not.toContainText('«');
	});

	test('[AC-67] types the answer on a QWERTY keyboard on touch devices, and shows its meaning', async ({
		page,
		isMobile
	}) => {
		await page.goto('/lesson/l9');
		for (let i = 0; i < 3; i++) {
			await page.getByRole('button', { name: /Next|On to the questions/ }).click();
		}
		for (;;) {
			await expect(page.locator('.feedback')).toHaveCount(0);
			if ((await page.locator('.prompt').innerText()) === 'Read this word') break;
			await answerCorrectly(page, { locale: 'en' });
		}
		if (isMobile) {
			const keys = page.getByRole('group', { name: 'Keyboard' }).getByRole('button');
			await expect(keys.first()).toHaveText('q');
			await expect(keys.nth(1)).toHaveText('w');
			await expect(keys.nth(10)).toHaveText('a');
		} else {
			await expect(
				page.getByRole('textbox', { name: 'Your reading, in Latin letters' })
			).toHaveAttribute('lang', 'en');
		}
		await typeAnswer(page, 'xxxxxx', 'en');
		const feedback = page.locator('.feedback');
		await expect(feedback).toContainText('Not quite');
		await expect(feedback).toContainText('Answer:');
		await expect(feedback).toContainText('Meaning:');
	});
});
