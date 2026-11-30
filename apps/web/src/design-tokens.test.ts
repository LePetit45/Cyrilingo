import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';

// SPEC.md › Design tokens: colour, spacing, font size, font family and radius come only from the
// `var(--…)` tokens of src/app.css. This scans every `<style>` block of a component and every
// other stylesheet under src/, and lists each declaration that types a value instead.
//
// What a checked value may still hold, besides `var(--…)`:
// - `0`, and the keywords `auto`, `inherit`, `initial`, `unset`, `revert`, `none`, `normal`,
//   `transparent` and `currentColor`: they are not design values;
// - percentages and viewport units (`50%`, `100dvh`): relative to the box or the screen;
// - unit-less numbers, which are factors inside `calc()` (`calc(-1 * var(--space-12))`);
// - `env(…)`, for the safe areas of the screen;
// - `calc()`, `min()`, `max()`, `clamp()` and `color-mix()` around the allowed parts.
// Anything with a length unit (px, rem, em…) or a colour literal (#hex, rgb(), hsl(), a named
// colour) is reported, a colour even in a local custom property. Only app.css, where the tokens are defined, is not scanned.

const SRC = new URL('.', import.meta.url).pathname;

const SPACING =
	/^(margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left|scroll-margin|scroll-padding)(-|$)/;
const FONT_SIZE = /^font-size$/;
const FONT_FAMILY = /^font-family$/;
const FONT = /^font$/;
const RADIUS = /^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/;
/** Properties whose named colours are checked (a named colour elsewhere is just a word). */
const COLOR_PROPERTY =
	/color|background|border|outline|shadow|fill|stroke|text-decoration|column-rule/;

const COLOR_FUNCTION = /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const HEX = /#[0-9a-f]{3,8}\b/i;
// The CSS named colours, but `transparent` and `currentColor`.
const NAMED_COLORS = new Set(
	`aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
	brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan
	darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
	darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue
	darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey
	dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray
	green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush
	lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray
	lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
	lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon
	mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
	mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
	navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
	paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
	rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna
	silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle
	tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(/\s+/)
);

/** A non-zero number with a unit that is a design value (not %, not a viewport unit). */
const LENGTH = /(?:^|[^\w.-])-?(\d*\.?\d+)(?:px|rem|em|ex|ch|cap|ic|lh|rlh|pt|pc|in|cm|mm|q)\b/gi;
const hasLength = (value: string) =>
	[...value.matchAll(LENGTH)].some((match) => Number(match[1]) !== 0);
const ALLOWED_FAMILIES = new Set(['inherit', 'initial', 'unset', 'revert']);

/** The value without its `var(--name)` references; a fallback after a comma is kept, to be checked. */
const withoutTokens = (value: string) =>
	value.replace(/var\(\s*--[\w-]+\s*\)/g, ' ').replace(/env\([^)]*\)/g, ' ');

/** Why a declaration types a raw value, or null when it uses tokens only. */
export function rawValue(property: string, value: string): string | null {
	const name = property.toLowerCase();
	const rest = withoutTokens(value);

	if (HEX.test(rest) || COLOR_FUNCTION.test(rest)) return 'colour';
	// A local custom property (`--edge: …`) is only checked for colours here: what its lengths
	// are for is known where it is used, as `var(--edge)`, from a token or not.
	if (name.startsWith('--')) return null;
	if (COLOR_PROPERTY.test(name)) {
		const words = rest.toLowerCase().match(/[a-z]+/g) ?? [];
		if (words.some((word) => NAMED_COLORS.has(word))) return 'colour';
	}

	if (FONT_FAMILY.test(name)) {
		return rest.trim() === '' || ALLOWED_FAMILIES.has(rest.trim()) ? null : 'font family';
	}
	if (FONT.test(name)) {
		if (rest.trim() === '' || ALLOWED_FAMILIES.has(rest.trim())) return null;
		return 'font (use font-size and font-family tokens)';
	}
	const kind = SPACING.test(name)
		? 'spacing'
		: FONT_SIZE.test(name)
			? 'font size'
			: RADIUS.test(name)
				? 'radius'
				: null;
	return kind && hasLength(rest) ? kind : null;
}

interface Violation {
	file: string;
	declaration: string;
	kind: string;
}

type CssNode = {
	type: string;
	property?: string;
	value?: string;
	block?: { children: CssNode[] };
	children?: CssNode[];
};

function walk(nodes: CssNode[], visit: (node: CssNode) => void) {
	for (const node of nodes) {
		visit(node);
		if (node.block) walk(node.block.children, visit);
		if (node.children) walk(node.children, visit);
	}
}

function violationsIn(file: string, source: string): Violation[] {
	const ast = parse(source, { modern: true });
	const found: Violation[] = [];
	if (!ast.css) return found;
	walk(ast.css.children as unknown as CssNode[], (node) => {
		if (node.type !== 'Declaration' || !node.property || node.value === undefined) return;
		const kind = rawValue(node.property, node.value);
		if (kind) found.push({ file, declaration: `${node.property}: ${node.value}`, kind });
	});
	return found;
}

function stylesheets(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return stylesheets(path);
		return /\.(svelte|css)$/.test(entry.name) ? [path] : [];
	});
}

describe('design tokens', () => {
	it('[AC-60] component styles take colour, spacing, font size, font family and radius only from tokens', () => {
		const files = stylesheets(SRC).filter((path) => relative(SRC, path) !== 'app.css');
		expect(files.length).toBeGreaterThan(20);
		const violations = files.flatMap((path) => {
			const text = readFileSync(path, 'utf8');
			const source = path.endsWith('.css') ? `<style>${text}</style>` : text;
			return violationsIn(relative(SRC, path), source);
		});
		expect(
			violations.map(({ file, declaration, kind }) => `${file}: ${declaration} (${kind})`)
		).toEqual([]);
	});

	it('[AC-60] tells raw values from tokens', () => {
		expect(rawValue('margin', '0 auto')).toBeNull();
		expect(rawValue('padding', 'var(--space-8) var(--space-16)')).toBeNull();
		expect(rawValue('padding', 'calc(var(--space-16) + env(safe-area-inset-bottom))')).toBeNull();
		expect(rawValue('margin', 'calc(-1 * var(--space-12))')).toBeNull();
		expect(rawValue('left', '50%')).toBeNull();
		expect(rawValue('border-radius', '50%')).toBeNull();
		expect(rawValue('color', 'currentColor')).toBeNull();
		expect(rawValue('background', 'transparent')).toBeNull();
		expect(rawValue('background', 'color-mix(in srgb, var(--a) 30%, var(--b))')).toBeNull();
		expect(rawValue('font', 'inherit')).toBeNull();
		expect(rawValue('font-family', 'var(--font-cyrillic)')).toBeNull();
		expect(rawValue('transition', 'color 0.2s')).toBeNull();
		expect(rawValue('width', '2rem')).toBeNull();
		expect(rawValue('margin-left', 'calc(var(--a) + max(0px, (100% - var(--b)) / 2))')).toBeNull();

		expect(rawValue('margin', '0 0 1.5rem')).toBe('spacing');
		expect(rawValue('gap', '2px')).toBe('spacing');
		expect(rawValue('top', 'calc(100% + 0.5rem)')).toBe('spacing');
		expect(rawValue('padding', 'var(--space-8, 4px)')).toBe('spacing');
		expect(rawValue('font-size', '1.25rem')).toBe('font size');
		expect(rawValue('border-radius', '999px')).toBe('radius');
		expect(rawValue('border-top-left-radius', '4px')).toBe('radius');
		expect(rawValue('font-family', 'monospace')).toBe('font family');
		expect(rawValue('font', '700 1rem var(--font-sans)')).toMatch(/^font/);
		expect(rawValue('color', '#fff')).toBe('colour');
		expect(rawValue('box-shadow', '0 4px 0 rgb(0 0 0 / 0.1)')).toBe('colour');
		expect(rawValue('border', '2px solid white')).toBe('colour');
		expect(rawValue('background', 'linear-gradient(#fff, var(--color-bg))')).toBe('colour');
		expect(rawValue('--edge', '#d99e00')).toBe('colour');
		expect(rawValue('--edge', 'var(--color-gold-dark)')).toBeNull();
	});
});
