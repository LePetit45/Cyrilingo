import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		name: 'core',
		environment: 'node',
		include: ['src/**/*.test.ts'],
		expect: { requireAssertions: true },
		// The composition tests replay 50 seeds; under coverage, on a CI runner shared with the
		// browser-mode component tests, that takes longer than the 5 s default.
		testTimeout: 30_000
	}
});
