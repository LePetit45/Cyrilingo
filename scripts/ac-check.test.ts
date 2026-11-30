import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { criteriaIds, main, missingCriteria, testFiles, testTitles } from './ac-check.ts';

// The ids of these fixtures are far above the real ones, so that the check, which also reads
// this file, finds no title naming a real criterion here except AC-74.
const SPEC = `# Spec

## Goals

- [AC-999] not a criterion: outside the section.

## Acceptance criteria

### Course

- [AC-901] First.
- [AC-902] Second.

### Accounts

- [AC-9012] Twelfth, listing [AC-903] in its text.

## Traceability

| AC-901–AC-9012 | not written yet |
`;

describe('criteriaIds', () => {
	it('lists the ids of the acceptance criteria section only', () => {
		expect(criteriaIds(SPEC)).toEqual(['AC-901', 'AC-902', 'AC-9012']);
	});

	it('refuses a spec without the section', () => {
		expect(() => criteriaIds('# Spec\n')).toThrow(/Acceptance criteria/);
	});
});

describe('testTitles', () => {
	it('reads the titles of test, it and describe, with modifiers and any quotes', () => {
		const source = [
			"describe('[AC-901] a group', () => {",
			"\tit('[AC-902] one', () => {});",
			'\ttest.describe.serial("[AC-903] serial", () => {});',
			'\ttest.only(`[AC-904] only`, () => {});',
			'\ttest(',
			"\t\t'[AC-905] a title on its own line',",
			'\t\tasync () => {}',
			'\t);',
			"\tit('it\\'s escaped', () => {});",
			'});'
		].join('\n');
		expect(testTitles(source)).toEqual([
			'[AC-901] a group',
			'[AC-902] one',
			'[AC-903] serial',
			'[AC-904] only',
			'[AC-905] a title on its own line',
			"it\\'s escaped"
		]);
	});

	it('ignores skipped tests, steps, comments and other strings', () => {
		const source = [
			"test.skip('[AC-901] skipped', () => {});",
			"it.todo('[AC-902] to do');",
			"test('a test', async () => {",
			"\tawait test.step('[AC-903] a step', async () => {});",
			"\texpect('[AC-904] not a title').toBeTruthy();",
			"\t// test('[AC-905] commented out', () => {});",
			"\ttest.skip(browserName !== 'chromium', '[AC-906] a condition');",
			'});'
		].join('\n');
		expect(testTitles(source)).toEqual(['a test']);
	});
});

describe('missingCriteria', () => {
	it('[AC-74] lists the criteria that no test title names', () => {
		const sources = ["it('[AC-901] covers the first', () => {});"];
		expect(missingCriteria(SPEC, sources)).toEqual(['AC-902', 'AC-9012']);
	});

	it('[AC-74] does not take a longer id, or an id outside a title, for the criterion', () => {
		const sources = [
			"it('[AC-9012] covers the twelfth', () => {});",
			"// AC-902 mentioned in a comment\nexpect('AC-902').toBeTruthy();"
		];
		expect(missingCriteria(SPEC, sources)).toEqual(['AC-901', 'AC-902']);
	});

	it('is empty once every criterion has a test, several ids in one title included', () => {
		const sources = ["it('[AC-901] [AC-902] AC-9012 all of them', () => {});"];
		expect(missingCriteria(SPEC, sources)).toEqual([]);
	});
});

describe('main', () => {
	let root: string;
	const run = () => {
		const lines: string[] = [];
		const code = main(root, (line) => lines.push(line));
		return { code, lines };
	};
	const write = (path: string, text: string) => {
		mkdirSync(join(root, path, '..'), { recursive: true });
		writeFileSync(join(root, path), text);
	};

	afterEach(() => rmSync(root, { recursive: true, force: true }));

	it('[AC-74] fails, listing the criteria without a test, then passes once they all have one', () => {
		root = mkdtempSync(join(tmpdir(), 'ac-check-'));
		write('SPEC.md', SPEC);
		write('packages/core/src/a.test.ts', "it('[AC-901] unit', () => {});");
		write('e2e/b.e2e.ts', "test('[AC-902] end to end', async () => {});");
		// Neither a dependency nor another kind of file counts.
		write('node_modules/x/c.test.ts', "it('[AC-9012] a dependency', () => {});");
		write('packages/core/src/d.ts', "it('[AC-9012] not a test file', () => {});");

		expect(run()).toEqual({
			code: 1,
			lines: ['1 of 3 acceptance criteria have no test whose title contains their id:', '  AC-9012']
		});

		write('apps/api/src/e.test.ts', "describe('[AC-9012] the twelfth', () => {});");
		expect(run()).toEqual({
			code: 0,
			lines: ['Every acceptance criterion (3) has a test whose title contains its id.']
		});
		expect(testFiles(root).length).toBe(3);
	});
});
