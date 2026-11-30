import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import app from './vite.config.js';

// Components and pages (`*.svelte.test.ts`), rendered in a real browser with the app's own
// SvelteKit build setup (SPEC.md › Tests and coverage). The other web tests run in Node.js
// (vite.config.ts).
export default defineConfig({
	plugins: app.plugins,
	test: {
		name: 'web-components',
		include: ['src/**/*.svelte.test.ts'],
		setupFiles: ['src/lib/ui/testing/browser-setup.ts'],
		expect: { requireAssertions: true },
		browser: {
			enabled: true,
			headless: true,
			// Muted, like the end-to-end tests: the components never make a sound.
			provider: playwright({ launchOptions: { args: ['--mute-audio'] } }),
			instances: [{ browser: 'chromium' }]
		}
	}
});
