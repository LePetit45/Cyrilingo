import { contrastViolations, everyScreen, scrollsSideways, type Visit } from './screens.js';
import { expect, test } from './test.js';

// Checks that hold on every screen and state (SPEC.md › Responsive, Contrast). The tours walk the
// whole app, two exams included, so each check runs on the projects where it tells something:
// - AC-61 at the three widths on desktop Chromium, and at 380 px on mobile Chrome, whose touch
//   layout differs (in-app keyboard on readings); the other browsers lay out the same CSS.
// - AC-64 on desktop Chromium at 380 and 1280 px: colours do not depend on the browser.

test.beforeEach(async ({ page }) => {
	// No animation halfway: a fading or sliding element would be measured mid-way.
	await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('[AC-61] no screen scrolls sideways at 380, 768 and 1280 pixels wide', async ({
	page,
	browserName
}, testInfo) => {
	const project = testInfo.project.name;
	test.skip(
		project !== 'chromium' && project !== 'mobile-chrome',
		'Run on desktop Chromium (3 widths) and mobile Chrome (touch layout, 380 px)'
	);
	test.setTimeout(300_000);
	const widths = project === 'chromium' ? [380, 768, 1280] : [380];
	const initial = page.viewportSize()!;

	const visit: Visit = async (screen) => {
		for (const width of widths) {
			await page.setViewportSize({ width, height: initial.height });
			expect.soft(await scrollsSideways(page), `${screen}, ${width} px`).toBe(false);
		}
		await page.setViewportSize(initial);
	};
	await everyScreen(page, visit, `${browserName}-${project}`);
});

test('[AC-64] axe-core finds no text under 4.5:1 on any screen', async ({
	page,
	browserName
}, testInfo) => {
	test.skip(testInfo.project.name !== 'chromium', 'Colours do not depend on the browser');
	test.setTimeout(300_000);
	const initial = page.viewportSize()!;

	const visit: Visit = async (screen) => {
		for (const width of [380, 1280]) {
			await page.setViewportSize({ width, height: initial.height });
			expect.soft(await contrastViolations(page), `${screen}, ${width} px`).toEqual([]);
		}
		await page.setViewportSize(initial);
	};
	await everyScreen(page, visit, browserName);
});
