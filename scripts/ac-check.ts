// `npm run ac:check`: fails when an acceptance criterion of SPEC.md has no test whose title
// contains its id (SPEC.md › Tests and coverage). The titles are read from the unit tests
// (`*.test.ts`) and the end-to-end tests (`*.e2e.ts`); no dependency, so CI runs it as is.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The ids of the criteria listed under "Acceptance criteria", in order: `AC-1`, `AC-2`… */
export function criteriaIds(spec: string): string[] {
	const start = spec.search(/^## Acceptance criteria$/m);
	if (start === -1) throw new Error('SPEC.md has no "## Acceptance criteria" section');
	const rest = spec.slice(start).replace(/^## Acceptance criteria$/m, '');
	const end = rest.search(/^## /m);
	const section = end === -1 ? rest : rest.slice(0, end);
	return [...section.matchAll(/^- \[(AC-\d+)\]/gm)].map((match) => match[1]);
}

// A call of test, it or describe, with modifiers (test.describe, it.only, test.describe.serial…)
// but not test.step, followed by a string title. Skipped and to-do tests prove nothing, so they
// do not count.
const TITLE =
	/\b(?:test|it|describe)((?:\.(?:describe|only|skip|todo|fixme|fails|concurrent|sequential|serial|parallel))*)\s*\(\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g;

/** The titles of the tests and test groups of a test file, comment lines left out. */
export function testTitles(source: string): string[] {
	const code = source
		.split('\n')
		.filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
		.join('\n');
	return [...code.matchAll(TITLE)]
		.filter(([, modifiers]) => !/\.(skip|todo|fixme)\b/.test(modifiers))
		.map((match) => match[2] ?? match[3] ?? match[4]);
}

/** The criteria of the spec that no test title names; `AC-1` is not named by `AC-12`. */
export function missingCriteria(spec: string, testSources: readonly string[]): string[] {
	const named = new Set(
		testSources.flatMap((source) =>
			testTitles(source).flatMap((title) => title.match(/\bAC-\d+\b/g) ?? [])
		)
	);
	return criteriaIds(spec).filter((id) => !named.has(id));
}

/** Every `*.test.ts` and `*.e2e.ts` file under a directory, dependencies and outputs left out. */
export function testFiles(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			const skipped = entry.name.startsWith('.') || ['node_modules', 'build'].includes(entry.name);
			return skipped ? [] : testFiles(path);
		}
		return /\.(test|e2e)\.ts$/.test(entry.name) ? [path] : [];
	});
}

/** Runs the check on a repository; returns the exit code. */
export function main(root: string, log = console.log): number {
	const spec = readFileSync(join(root, 'SPEC.md'), 'utf8');
	const sources = testFiles(root).map((file) => readFileSync(file, 'utf8'));
	const total = criteriaIds(spec).length;
	const missing = missingCriteria(spec, sources);
	if (missing.length === 0) {
		log(`Every acceptance criterion (${total}) has a test whose title contains its id.`);
		return 0;
	}
	log(
		`${missing.length} of ${total} acceptance criteria have no test whose title contains their id:`
	);
	for (const id of missing) log(`  ${id}`);
	return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	process.exitCode = main(resolve(import.meta.dirname, '..'));
}
