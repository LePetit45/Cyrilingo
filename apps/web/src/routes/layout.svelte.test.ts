import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { api } from '#lib/api/client.js';
import { m } from '#lib/i18n/index.js';
import { asGuest, asSignedIn, at } from '#lib/ui/testing/component.js';
import PlayLayout from './(play)/+layout.svelte';
import AboutPage from './(tabs)/about/+page.svelte';
import TabsLayout from './(tabs)/+layout.svelte';
import RootLayout from './+layout.svelte';
import { version } from '../../../../package.json';

const children = createRawSnippet(() => ({ render: () => '<p>Page content</p>' }));
const layoutProps = { children, data: {}, params: {} } as never;

describe('root layout', () => {
	it('[AC-8] sends nothing to the API on a guest device', async () => {
		asGuest();
		await render(RootLayout, layoutProps);
		await expect.element(page.getByText('Page content')).toBeVisible();
		window.dispatchEvent(new Event('online'));
		expect(api.getAccount).not.toHaveBeenCalled();
		expect(api.getProgress).not.toHaveBeenCalled();
	});

	it('checks the session and syncs the progress of a signed-in device, and again once online', async () => {
		asSignedIn();
		await render(RootLayout, layoutProps);
		await expect.poll(() => api.getProgress).toHaveBeenCalledTimes(1);
		expect(api.getAccount).toHaveBeenCalled();
		window.dispatchEvent(new Event('online'));
		await expect.poll(() => api.getProgress).toHaveBeenCalledTimes(2);
	});
});

describe('tab layout', () => {
	it('marks the tab of the current page', async () => {
		at('/lists');
		await render(TabsLayout, layoutProps);
		const nav = page.getByRole('navigation', { name: m.nav.label });
		await expect
			.element(nav.getByRole('link', { name: m.nav.lists }))
			.toHaveAttribute('aria-current', 'page');
		await expect
			.element(nav.getByRole('link', { name: m.nav.path }))
			.not.toHaveAttribute('aria-current');
		await expect
			.element(nav.getByRole('link', { name: m.nav.review }))
			.toHaveAttribute('href', '/review');
		expect(document.querySelector('main')!.classList.contains('wide')).toBe(false);
	});

	it('gives the path its wide layout', async () => {
		at('/');
		await render(TabsLayout, layoutProps);
		await expect
			.element(page.getByRole('link', { name: m.nav.path }))
			.toHaveAttribute('aria-current', 'page');
		expect(document.querySelector('main')!.classList.contains('wide')).toBe(true);
	});
});

describe('play layout and about page', () => {
	it('shows a session without the tab bar', async () => {
		await render(PlayLayout, layoutProps);
		await expect.element(page.getByText('Page content')).toBeVisible();
		await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
	});

	it('shows the version of the app', async () => {
		await render(AboutPage);
		await expect.element(page.getByText(m.about.version(version))).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.about.back }))
			.toHaveAttribute('href', '/settings');
	});
});
