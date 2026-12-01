import { goto } from '$app/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api, GOOGLE_SIGN_IN_URL } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { account } from '#lib/ui/state/account.svelte.js';
import { app } from '#lib/ui/state/app.svelte.js';
import { asGuest, at } from '#lib/ui/testing/component.js';
import GooglePage from './+page.svelte';

beforeEach(() => asGuest({ completedLessons: ['l1'], examPassed: false }, { welcomed: false }));

describe('Google sign-in return page', () => {
	it('[AC-22] loads the account, merges the device progress, then opens the path', async () => {
		at('/signin/google?signed_in=1');
		await render(GooglePage);
		await expect.poll(() => vi.mocked(goto).mock.calls).toEqual([['/', { replaceState: true }]]);
		expect(account.signedIn).toBe(true);
		expect(api.mergeProgress).toHaveBeenCalledWith({ completedLessons: ['l1'], examPassed: false });
		expect(app.settings.welcomed).toBe(true);
	});

	it('says when linking removed the password, and offers to choose one', async () => {
		at('/signin/google?notice=password_removed');
		await render(GooglePage);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent(m.google.passwordRemovedTitle);
		await expect.element(page.getByText(m.google.passwordRemoved)).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.google.choosePassword }))
			.toHaveAttribute('href', '/settings/password');
		expect(goto).not.toHaveBeenCalled();
	});

	it('shows the error Google sign-in came back with, and a retry', async () => {
		at('/signin/google?error=google_unverified');
		await render(GooglePage);
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent(m.google.errors.google_unverified);
		await expect
			.element(page.getByRole('link', { name: m.google.retry }))
			.toHaveAttribute('href', GOOGLE_SIGN_IN_URL);
		expect(api.getAccount).not.toHaveBeenCalled();
	});

	it('shows an unknown error as a failed sign-in', async () => {
		at('/signin/google?error=something_else');
		await render(GooglePage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.google.errors.google_failed);
	});

	it('retries loading the account when it failed', async () => {
		at('/signin/google?signed_in=1');
		vi.mocked(api.getAccount).mockResolvedValueOnce({ ok: false, error: 'network' });
		await render(GooglePage);
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.network);
		await page.getByRole('button', { name: m.google.retry }).click();
		await expect.poll(() => vi.mocked(goto).mock.calls).toHaveLength(1);
	});

	it('sends a visit without an answer from Google to the sign-in page', async () => {
		at('/signin/google');
		await render(GooglePage);
		await expect.element(page.getByText(m.google.finishing)).toBeVisible();
		expect(goto).toHaveBeenCalledWith('/signin', { replaceState: true });
	});
});
