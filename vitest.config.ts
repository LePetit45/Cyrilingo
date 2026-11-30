import { defineConfig } from 'vitest/config';

// One Vitest run over every workspace; each one keeps its own config. `npm run coverage` measures
// the whole code at once (SPEC.md › Tests and coverage).
export default defineConfig({
	test: {
		projects: [
			'packages/core',
			'apps/web',
			'apps/web/vitest.components.config.ts',
			'apps/api',
			// The repository's own tooling (npm run ac:check).
			{
				test: {
					name: 'scripts',
					environment: 'node',
					include: ['scripts/**/*.test.ts'],
					expect: { requireAssertions: true }
				}
			}
		],
		coverage: {
			provider: 'v8',
			include: [
				'packages/core/src/**/*.ts',
				'apps/web/src/**/*.{ts,svelte}',
				'apps/api/src/**/*.ts',
				'scripts/**/*.{js,ts}'
			],
			exclude: [
				// The tests themselves, and declarations, which hold no code.
				'**/*.test.ts',
				'**/*.d.ts',
				// Test helpers: fakes and fixtures only the tests run (FakeSpeechClient, the fake
				// Google client, the throwaway databases, the in-memory API and stores).
				'**/testing.ts',
				'**/testing/**',
				'apps/api/src/auth/google-testing.ts',
				'apps/api/src/db/global-setup.ts',
				// The API the end-to-end tests start, run by Playwright only.
				'apps/api/src/e2e-server.ts',
				// Process entry points: they read the environment, then start what the tests cover
				// (startServer, createMcpServer, migrate, seed) and exit the process on failure.
				'apps/api/src/main.ts',
				'apps/api/src/mcp-main.ts',
				'apps/api/src/db/migrate-cli.ts',
				// Type-only modules: nothing runs.
				'packages/core/src/content/types.ts',
				'apps/api/src/db/schema.ts',
				// SvelteKit configuration: the app-wide page options (prerender, no SSR).
				'apps/web/src/routes/+layout.ts',
				// Scripts that call an external provider (Azure text-to-speech).
				'scripts/audio/**',
				// Developer tools run by hand, not part of the app: they start the dev servers or
				// draw the icons.
				'scripts/dev.js',
				'scripts/generate-icons.js'
			],
			reporter: ['text', 'json-summary'],
			thresholds: { lines: 80, branches: 80 }
		}
	}
});
