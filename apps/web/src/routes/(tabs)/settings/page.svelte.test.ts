import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { account } from '#lib/ui/state/account.svelte.js';
import { app } from '#lib/ui/state/app.svelte.js';
import { asGuest, asSignedIn, at } from '#lib/ui/testing/component.js';
import TabBar from '#lib/ui/TabBar.svelte';
import SettingsPage from './+page.svelte';

const KEY = 'a'.repeat(43);
const confirmIn = (label: string) => page.getByRole('dialog').getByRole('button', { name: label });

beforeEach(() => at('/settings'));

describe('settings page, as a guest', () => {
	beforeEach(() => asGuest({ completedLessons: ['l1'], examPassed: false }));

	it('invites to sign in or sign up', async () => {
		await render(SettingsPage);
		await expect.element(page.getByText(m.account.guestInvite)).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.account.signIn }))
			.toHaveAttribute('href', '/signin');
		await expect
			.element(page.getByRole('link', { name: m.account.signUp }))
			.toHaveAttribute('href', '/signup');
		await expect.element(page.getByText(m.agent.section)).not.toBeInTheDocument();
	});

	it('switches the sounds on and off', async () => {
		await render(SettingsPage);
		const effects = page.getByRole('switch', { name: m.settings.soundEffects });
		await expect.element(effects).toBeChecked();
		await effects.click();
		await expect.element(effects).not.toBeChecked();
		expect(app.settings.soundEffects).toBe(false);
		await page.getByRole('switch', { name: m.settings.sound }).click();
		expect(app.settings.sound).toBe(false);
	});

	it('resets the progress after confirmation', async () => {
		await render(SettingsPage);
		await page.getByRole('button', { name: m.settings.reset }).click();
		await expect.element(page.getByRole('dialog')).toHaveTextContent(m.settings.resetMessage);
		await confirmIn(m.settings.resetConfirm).click();
		await expect.element(page.getByText(m.settings.resetDone)).toBeVisible();
		expect(app.progress.completedLessons).toEqual([]);
		expect(api.resetProgress).not.toHaveBeenCalled();
	});
});

describe('settings page, signed in', () => {
	beforeEach(() => asSignedIn({ hasPassword: true, providers: ['google'] }));

	it('shows the account and how it signs in', async () => {
		await render(SettingsPage);
		await expect.element(page.getByText(account.email!)).toBeVisible();
		await expect
			.element(page.getByText(`${m.account.withPassword} · ${m.account.withGoogle}`))
			.toBeVisible();
		await expect.element(page.getByRole('link', { name: m.account.changePassword })).toBeVisible();
	});

	it('shows the e-mail before the API described the account', async () => {
		account.details = null;
		await render(SettingsPage);
		await expect.element(page.getByText(account.email!)).toBeVisible();
		await expect.element(page.getByText(m.account.signInWith)).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('textbox', { name: m.agent.key }))
			.toHaveAttribute('placeholder', '');
	});

	it('offers to set a password to an account without one', async () => {
		asSignedIn({ hasPassword: false, providers: ['google'] });
		await render(SettingsPage);
		await expect.element(page.getByRole('link', { name: m.account.setPassword })).toBeVisible();
	});

	it('signs out', async () => {
		await render(SettingsPage);
		await page.getByRole('button', { name: m.account.signOut }).click();
		await expect.element(page.getByText(m.account.signedOut)).toBeVisible();
		expect(account.signedIn).toBe(false);
		await expect.element(page.getByText(m.account.guestInvite)).toBeVisible();
	});

	it('shows a failed sign-out as a sentence', async () => {
		vi.mocked(api.signOut).mockResolvedValueOnce({ ok: false, error: 'network' });
		await render(SettingsPage);
		await page.getByRole('button', { name: m.account.signOut }).click();
		await expect.element(page.getByText(m.errors.network)).toBeVisible();
		expect(account.signedIn).toBe(true);
	});

	it('deletes the account after confirmation', async () => {
		await render(SettingsPage);
		await page.getByRole('button', { name: m.account.deleteAccount }).click();
		await confirmIn(m.account.deleteConfirm).click();
		await expect.element(page.getByText(m.account.deleted)).toBeVisible();
		expect(api.deleteAccount).toHaveBeenCalled();
		expect(account.signedIn).toBe(false);
	});

	it('[AC-53] regenerates the agent key after confirmation, shows it, and copies it', async () => {
		asSignedIn({ hasAgentToken: true });
		await render(SettingsPage);
		const key = page.getByRole('textbox', { name: m.agent.key });
		await expect.element(key).toHaveValue('••••••••••••••••');
		await expect.element(page.getByRole('button', { name: m.agent.copy })).toBeDisabled();

		await page.getByRole('button', { name: m.agent.regenerate }).click();
		await expect.element(page.getByRole('dialog')).toHaveTextContent(m.agent.regenerateMessage);
		await confirmIn(m.agent.regenerateConfirm).click();
		await expect.element(key).toHaveValue(KEY);

		const writeText = vi.fn(async () => {});
		vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as never);
		await page.getByRole('button', { name: m.agent.copy }).click();
		expect(writeText).toHaveBeenCalledWith(KEY);
		await expect.element(page.getByRole('button', { name: m.agent.copied })).toBeVisible();
	});

	it('makes a first agent key without asking, and survives a refused clipboard', async () => {
		asSignedIn({ hasAgentToken: false });
		await render(SettingsPage);
		await expect
			.element(page.getByRole('textbox', { name: m.agent.key }))
			.toHaveAttribute('placeholder', m.agent.none);
		await page.getByRole('button', { name: m.agent.regenerate }).click();
		await expect.element(page.getByRole('textbox', { name: m.agent.key })).toHaveValue(KEY);
		vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({
			writeText: async () => Promise.reject(new Error('NotAllowedError'))
		} as never);
		await page.getByRole('button', { name: m.agent.copy }).click();
		await expect.element(page.getByRole('button', { name: m.agent.copy })).toBeVisible();
	});

	it('shows a refused agent key as a sentence', async () => {
		asSignedIn({ hasAgentToken: false });
		vi.mocked(api.regenerateAgentToken).mockResolvedValueOnce({ ok: false, error: 'network' });
		await render(SettingsPage);
		await page.getByRole('button', { name: m.agent.regenerate }).click();
		await expect.element(page.getByText(m.errors.network)).toBeVisible();
	});

	it('explains the agent key, with the MCP address', async () => {
		await render(SettingsPage);
		const help = page.getByRole('button', { name: m.agent.help });
		await help.click();
		await expect.element(help).toHaveAttribute('aria-expanded', 'true');
		await expect
			.element(page.getByRole('tooltip'))
			.toHaveTextContent(m.agent.serverAddress('http://localhost/mcp'));
		await help.click();
		await expect.element(help).toHaveAttribute('aria-expanded', 'false');
	});

	it('resets the account progress, and shows a failure', async () => {
		await render(SettingsPage);
		vi.mocked(api.resetProgress).mockResolvedValueOnce({ ok: false, error: 'network' });
		await page.getByRole('button', { name: m.settings.reset }).click();
		await expect
			.element(page.getByRole('dialog'))
			.toHaveTextContent(m.settings.resetMessageSignedIn);
		await confirmIn(m.settings.resetConfirm).click();
		await expect.element(page.getByText(m.errors.network)).toBeVisible();

		await page.getByRole('button', { name: m.settings.reset }).click();
		await confirmIn(m.settings.resetConfirm).click();
		await expect.element(page.getByText(m.settings.resetDone)).toBeVisible();
		expect(api.resetProgress).toHaveBeenCalledTimes(2);
	});
});

describe('settings page, language', () => {
	beforeEach(() => asGuest());

	it('[AC-65] switches the interface at once, each language named in itself', async () => {
		await render(SettingsPage);
		await expect.element(page.getByRole('radio', { name: 'Français' })).toBeChecked();
		// Each name is tagged with its own language, for screen readers.
		expect(document.querySelector('label[lang="en"]')?.textContent?.trim()).toBe('English');
		expect(document.querySelector('label[lang="fr"]')?.textContent?.trim()).toBe('Français');

		await page.getByRole('radio', { name: 'English' }).click();
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Settings');
		await expect.element(page.getByRole('radiogroup', { name: 'Language' })).toBeVisible();
		expect(app.settings.language).toBe('en');

		await page.getByRole('radio', { name: 'Français' }).click();
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Réglages');
		expect(app.settings.language).toBe('fr');
	});

	it('[AC-65] switches the navigation bar too, without a reload', async () => {
		await render(TabBar);
		await render(SettingsPage);
		const nav = page.getByRole('navigation');
		await expect.element(nav.getByRole('link', { name: 'Parcours' })).toBeVisible();

		await page.getByRole('radio', { name: 'English' }).click();
		await expect.element(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
		await expect.element(nav.getByRole('link', { name: 'Path' })).toBeVisible();
		await expect.element(nav.getByRole('link', { name: 'More' })).toBeVisible();

		await page.getByRole('radio', { name: 'Français' }).click();
	});
});
