// Runs before every component test file, in the browser (vitest.components.config.ts). Test code
// only.
import { beforeEach, vi } from 'vitest';
// The design tokens: component styles use only var(--…), so without them a layout breaks.
import '../../../app.css';

// Muted, like the end-to-end tests (e2e/test.ts): no Web Audio, recordings never play.
Object.defineProperty(window, 'AudioContext', { value: undefined, configurable: true });
HTMLMediaElement.prototype.play = () => Promise.resolve();

// The page is rendered outside a running SvelteKit app: navigation is recorded, the URL is set by
// each test (`page.url = …`), and the API is a fake whose every call succeeds unless a test says
// otherwise (vi.mocked(api.x)).
vi.mock('$app/navigation', () => ({ goto: vi.fn(async () => {}) }));
vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/') } }));
vi.mock('#lib/api/client.js', async (importOriginal) => {
	const { fakeApi } = await import('#lib/api/testing.js');
	return { ...(await importOriginal<object>()), api: fakeApi() };
});

beforeEach(() => {
	// Every test starts as a new visitor: the files share the origin, so they share the storage.
	localStorage.clear();
	sessionStorage.clear();
	vi.resetAllMocks();
});
