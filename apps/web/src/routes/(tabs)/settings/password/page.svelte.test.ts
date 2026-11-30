import { goto } from '$app/navigation';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { account } from '#lib/ui/state/account.svelte.js';
import { asGuest, asSignedIn } from '#lib/ui/testing/component.js';
import PasswordPage from './+page.svelte';

describe('password page', () => {
	it('[AC-18] changes the password, asking the current one', async () => {
		asSignedIn({ hasPassword: true });
		await render(PasswordPage);
		await page.getByLabelText(m.password.current).fill('old password');
		await page.getByLabelText(m.password.next).fill('a new password');
		await page.getByRole('button', { name: m.password.save }).click();
		await expect.element(page.getByText(m.password.saved)).toBeVisible();
		expect(api.setPassword).toHaveBeenCalledWith({
			currentPassword: 'old password',
			newPassword: 'a new password'
		});
		await expect.element(page.getByLabelText(m.password.next)).toHaveValue('');
	});

	it('[AC-18] sets a first password without asking for one', async () => {
		asSignedIn({ hasPassword: false });
		await render(PasswordPage);
		await expect.element(page.getByLabelText(m.password.current)).not.toBeInTheDocument();
		await page.getByLabelText(m.password.next).fill('a new password');
		await page.getByRole('button', { name: m.password.save }).click();
		expect(api.setPassword).toHaveBeenCalledWith({
			currentPassword: undefined,
			newPassword: 'a new password'
		});
	});

	it('shows a refusal as a sentence', async () => {
		asSignedIn({ hasPassword: true });
		vi.mocked(api.setPassword).mockResolvedValueOnce({ ok: false, error: 'wrong_password' });
		await render(PasswordPage);
		await page.getByLabelText(m.password.current).fill('wrong one');
		await page.getByLabelText(m.password.next).fill('a new password');
		await page.getByRole('button', { name: m.password.save }).click();
		await expect.element(page.getByRole('alert')).toHaveTextContent(m.errors.wrong_password);
		expect(account.signedIn).toBe(true);
	});

	it('sends a guest back to the settings', async () => {
		asGuest();
		await render(PasswordPage);
		expect(goto).toHaveBeenCalledWith('/settings');
	});
});
