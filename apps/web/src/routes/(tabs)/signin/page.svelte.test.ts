import { goto } from '$app/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api, GOOGLE_SIGN_IN_URL } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { account } from '#lib/ui/state/account.svelte.js';
import { app } from '#lib/ui/state/app.svelte.js';
import { asGuest } from '#lib/ui/testing/component.js';
import SignUpPage from '../signup/+page.svelte';
import SignInPage from './+page.svelte';

async function fill(email: string, password: string) {
	await page.getByLabelText(m.auth.email).fill(email);
	await page.getByLabelText(m.auth.password).fill(password);
}

beforeEach(() => asGuest(undefined, { welcomed: false }));

describe('sign-in page', () => {
	it('signs in, then opens the path past the welcome screen', async () => {
		await render(SignInPage);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent(m.auth.signInTitle);
		await fill('Ana@Example.com', 'a password');
		await page.getByRole('button', { name: m.auth.signIn }).click();
		await expect.poll(() => vi.mocked(goto).mock.calls).toEqual([['/']]);
		expect(api.signIn).toHaveBeenCalledWith('Ana@Example.com', 'a password');
		expect(account.email).toBe('ana@example.com');
		expect(app.settings.welcomed).toBe(true);
	});

	it('shows a refusal as a sentence from the locale file', async () => {
		vi.mocked(api.signIn).mockResolvedValueOnce({ ok: false, error: 'invalid_credentials' });
		await render(SignInPage);
		await fill('ana@example.com', 'wrong password');
		await page.getByRole('button', { name: m.auth.signIn }).click();
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.invalid_credentials);
		expect(goto).not.toHaveBeenCalled();
		expect(account.signedIn).toBe(false);
	});

	it('offers Google and the sign-up page', async () => {
		await render(SignInPage);
		await expect
			.element(page.getByRole('link', { name: m.auth.google }))
			.toHaveAttribute('href', GOOGLE_SIGN_IN_URL);
		await expect
			.element(page.getByRole('link', { name: m.auth.toSignUp }))
			.toHaveAttribute('href', '/signup');
	});
});

describe('sign-up page', () => {
	it('creates the account, then opens the path', async () => {
		await render(SignUpPage);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent(m.auth.signUpTitle);
		await expect.element(page.getByText(m.auth.passwordHint)).toBeVisible();
		await fill('new@example.com', 'a long password');
		await page.getByRole('button', { name: m.auth.signUp }).click();
		await expect.poll(() => vi.mocked(goto).mock.calls).toEqual([['/']]);
		expect(api.signUp).toHaveBeenCalledWith('new@example.com', 'a long password');
	});

	it('says an account already exists for the address', async () => {
		vi.mocked(api.signUp).mockResolvedValueOnce({ ok: false, error: 'email_taken' });
		await render(SignUpPage);
		await fill('ana@example.com', 'a long password');
		await page.getByRole('button', { name: m.auth.signUp }).click();
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.email_taken);
		await expect
			.element(page.getByRole('link', { name: m.auth.toSignIn }))
			.toHaveAttribute('href', '/signin');
	});
});
