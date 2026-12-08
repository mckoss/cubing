// The speedcubing methods in rubikon/: CFOP (f2l.rbk, oll.rbk, pll.rbk, and
// the methods made of them: cfop4look.rbk, cfopFull.rbk), Roux (cmll.rbk,
// lse.rbk, roux.rbk) and ZZ (eocross.rbk, zzf2l.rbk, coll.rbk, zz.rbk).
//
// Each step's sequences are checked on the engine: every one solves a case
// of its step and disturbs nothing else, together they are all the cases
// there are, and the step's algo solves every case however the top is
// turned.  The methods then solve random scrambles.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseRubikon } from './parse';
import type { RubikonFile } from './ast';
import { relativeToCenters } from './conditions';
import { engineMoves, type Moves } from './moves';
import { evaluateModule, physicalMoves, runMain } from './runtime';
import type { Value } from './values';
import { Permutation } from '../cube/permutation';
import {
	applyMoves,
	FACES,
	invertMoves,
	parseMoves,
	perm,
	permutationOf,
	type Move
} from '../cube/moves';
import { MoveList } from '../cube/move-list';
import type { Location, Turns } from '../cube/types';

const SOLVED = Permutation.identity();

function source(name: string): string {
	return readFileSync(new URL(`../../../rubikon/${name}.rbk`, import.meta.url), 'utf8');
}

const NAMES = [
	'cfop',
	'basic',
	'f2l',
	'oll',
	'pll',
	'cfop4look',
	'cfopFull',
	'cmll',
	'lse',
	'roux',
	'eocross',
	'zzf2l',
	'coll',
	'zz'
] as const;
const SOURCES = new Map(NAMES.map((name) => [name as string, source(name)]));
const FILES = new Map<string, RubikonFile>(
	[...SOURCES].map(([name, text]) => [name, parseRubikon(text)])
);

// Each module's own definitions, by name.
const EXPORTS = new Map<string, ReadonlyMap<string, Value>>();
for (const name of ['cfop', 'f2l', 'oll', 'pll', 'cmll', 'lse', 'eocross', 'zzf2l', 'coll']) {
	const file = FILES.get(name);
	if (file === undefined) throw new Error(name);
	EXPORTS.set(name, evaluateModule(file, EXPORTS).exports);
}

// What a module's sequence does to a solved cube (as it reads relative to
// the centers: some sequences turn slices).
function sequence(module: string, name: string): Permutation {
	const value = EXPORTS.get(module)?.get(name);
	if (value?.kind !== 'moves') {
		throw new Error(`${module}.${name} isn't a sequence`);
	}
	const made = permutationOf(engineMoves(value.moves));
	// It leaves the cube held as it was.
	expect(
		CENTERS.every((c) => made.apply(c) === c),
		`${name} keeps the centers`
	).toBe(true);
	return relativeToCenters(made);
}

// The cube a sequence solves.
function caseOf(module: string, name: string): Permutation {
	return sequence(module, name).inverse();
}

// Run an algo of one of the modules on a cube: the cube after (relative to
// the centers), and the moves made.
function solve(algo: string, start: Permutation): { state: Permutation; moves: Move[] } {
	const main = parseRubikon(
		`import f2l\nimport oll\nimport pll\nimport cmll\nimport lse\nimport roux\nimport eocross\nimport zzf2l\nimport coll\nalgo main { do ${algo} }`
	);
	const result = runMain(main, start, undefined, FILES);
	return { state: relativeToCenters(result.state), moves: physicalMoves(result.events) };
}

function turned(state: Permutation, moves: string): Permutation {
	return applyMoves(state, parseMoves(moves));
}

// Face turns, as the move history counts them.
function faceTurns(moves: Move[]): number {
	const list = new MoveList();
	list.add(moves);
	return list.history()[0]?.faceTurns ?? 0;
}

const CENTERS: Location[] = ['u', 'd', 'f', 'b', 'l', 'r'];
const D_EDGES: Location[] = ['df', 'dr', 'db', 'dl'];
const SLOTS: [Location, Location][] = [
	['dfr', 'fr'],
	['dlf', 'fl'],
	['dbl', 'bl'],
	['drb', 'br']
];
const F2L: Location[] = [...D_EDGES, ...SLOTS.flat()];
// The top layer's places, in reading order seen from above.
const TOP: Location[] = ['ulb', 'ub', 'ubr', 'ul', 'ur', 'ufl', 'uf', 'urf'];
const TOP_CORNERS: Location[] = ['urf', 'ufl', 'ulb', 'ubr'];
const TOP_EDGES: Location[] = ['uf', 'ur', 'ub', 'ul'];

function fixes(state: Permutation, places: readonly Location[]): boolean {
	return places.every((p) => state.apply(p) === p);
}

// Whether every top sticker is on top.
function oriented(state: Permutation): boolean {
	return TOP.every((p) => state.apply(p).startsWith('u'));
}

// Which top stickers are on top (the orientation of the last layer).
function orientation(state: Permutation): string {
	const from = state.inverse();
	return TOP.map((p) => (from.apply(p).startsWith('u') ? 'u' : twist(from.apply(p)))).join('');
}

// A piece's twist, for a sticker of it: which letter is u.
function twist(sticker: Location): string {
	return String(sticker.indexOf('u'));
}

function numbered(prefix: string, count: number): string[] {
	return Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);
}

const TOP_TURNS = ['', 'U', 'U2', "U'"];
const CUBE_TURNS = ['', 'y', 'y2', "y'"];

describe('oll.rbk', () => {
	const names = numbered('oll', 57);
	const cases = new Map(names.map((name) => [name, caseOf('oll', name)]));

	it('has 57 sequences, each orienting the last layer and keeping the first two', () => {
		for (const [name, state] of cases) {
			expect(fixes(state, F2L), `${name} keeps the first two layers`).toBe(true);
			expect(oriented(state), `${name} isn't a case`).toBe(false);
			expect(oriented(SOLVED), name).toBe(true);
		}
	});

	it('covers every way the last layer can be turned', () => {
		// 3^4 / 3 corner twists times 2^4 / 2 edge flips: 216, one of them solved.
		const seen = new Map<string, string>();
		for (const [name, state] of cases) {
			const own = new Set(CUBE_TURNS.map((y) => orientation(turned(state, y))));
			for (const key of own) {
				expect(seen.get(key), `${name} is the same case as ${seen.get(key)}`).toBeUndefined();
				seen.set(key, name);
			}
		}
		expect(seen.size).toBe(215);
	});

	for (const algo of ['orient', 'orient2']) {
		it(`${algo} solves every case, however the top is turned`, () => {
			for (const [name, state] of cases) {
				for (const u of TOP_TURNS) {
					const start = turned(state, u);
					const { state: end, moves } = solve(`oll.${algo}`, start);
					expect(oriented(end) && fixes(end, F2L), `${name} after ${u}`).toBe(true);
					if (algo === 'orient') {
						// One look: a turn of the top at most, then the case's sequence.
						const own = engineMoves(valueMoves('oll', name));
						expect(faceTurns(moves), name).toBeLessThanOrEqual(faceTurns(own) + 1);
					}
				}
			}
		});
	}
});

function valueMoves(module: string, name: string): Moves {
	const value = EXPORTS.get(module)?.get(name);
	if (value?.kind !== 'moves') throw new Error(`${module}.${name}`);
	return value.moves;
}

const PLLS = [
	'uPermA',
	'uPermB',
	'hPerm',
	'zPerm',
	'aPermA',
	'aPermB',
	'ePerm',
	'tPerm',
	'jPermA',
	'jPermB',
	'fPerm',
	'rPermA',
	'rPermB',
	'yPerm',
	'vPerm',
	'nPermA',
	'nPermB',
	'gPermA',
	'gPermB',
	'gPermC',
	'gPermD'
];

// Each let in a file's source, with the comment on the line after it.
function letComments(text: string): Map<string, string> {
	const lines = text.split('\n');
	const found = new Map<string, string>();
	lines.forEach((line, i) => {
		const name = /^let\s+(\w+)/.exec(line)?.[1];
		const comment = /^\s*#\s*(.*?)\s*$/.exec(lines[i + 1] ?? '')?.[1];
		if (name !== undefined && comment !== undefined) found.set(name, comment);
	});
	return found;
}

describe('pll.rbk', () => {
	const cases = new Map(PLLS.map((name) => [name, caseOf('pll', name)]));

	it('has 21 sequences, each permuting the last layer and keeping the rest', () => {
		for (const [name, state] of cases) {
			expect(fixes(state, F2L), `${name} keeps the first two layers`).toBe(true);
			expect(oriented(state), `${name} keeps the top face`).toBe(true);
			expect(state.isIdentity(), name).toBe(false);
		}
	});

	it('says under each sequence the permutation it makes', () => {
		const comments = letComments(SOURCES.get('pll') ?? '');
		expect([...comments.keys()]).toEqual(PLLS);
		// "then U": the pieces cycle as written, then the top turns.
		const then: Record<string, Turns | 0> = {
			'': 0,
			", then U'": 1,
			', then U2': 2,
			', then U': 3
		};
		for (const [name, comment] of comments) {
			const match = /^(\(.*\))(, then U['2]?)?$/.exec(comment);
			expect(match, `${name}: ${comment}`).not.toBeNull();
			const undo = then[match?.[2] ?? ''] ?? 0;
			const made = sequence('pll', name);
			const cycles = undo === 0 ? made : made.compose(perm('U', undo));
			expect(cycles.toString(), name).toBe(match?.[1]);
		}
	});

	// Every state of the last layer with the top face done: 4! corner and 4!
	// edge arrangements, half of them possible.
	const states = new Map<string, Permutation>([[SOLVED.toString(), SOLVED]]);
	for (const state of cases.values()) {
		for (const y of CUBE_TURNS) {
			for (const u of ['', ...TOP_TURNS.slice(1)]) {
				const seen = turned(state, `${y} ${u}`.trim());
				states.set(seen.toString(), seen);
			}
		}
	}
	for (const u of TOP_TURNS.slice(1)) states.set(turned(SOLVED, u).toString(), turned(SOLVED, u));

	it('covers every arrangement of the last layer', () => {
		expect(states.size).toBe(288);
	});

	for (const algo of ['permute', 'permute2']) {
		it(`${algo} solves every arrangement`, () => {
			for (const start of states.values()) {
				const { state: end } = solve(`pll.${algo}`, start);
				expect(end.toString(), `from ${start.toString()}`).toBe('()');
			}
		});
	}

	it('permute makes one sequence, and a turn of the top before or after it at most', () => {
		for (const [name, state] of cases) {
			const own = faceTurns(engineMoves(valueMoves('pll', name)));
			for (const u of TOP_TURNS) {
				const { moves } = solve('pll.permute', turned(state, u));
				expect(faceTurns(moves), name).toBeLessThanOrEqual(own + 1);
			}
		}
	});
});

function random(seed: number): () => number {
	return (): number => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function scrambles(seed: number, count: number): Permutation[] {
	const rand = random(seed);
	const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)] as T;
	const turns: readonly Turns[] = [1, 2, 3];
	return Array.from({ length: count }, () =>
		permutationOf(
			Array.from({ length: 30 }, (): Move => ({ name: pick(FACES), turns: pick(turns) }))
		)
	);
}

describe('f2l.rbk', () => {
	const names = numbered('pair', 41);
	const cases = new Map(names.map((name) => [name, caseOf('f2l', name)]));
	const others = [...D_EDGES, ...SLOTS.slice(1).flat()];

	it('has 41 sequences, each solving the front right pair and keeping the rest', () => {
		for (const [name, state] of cases) {
			expect(fixes(state, others), `${name} keeps the cross and the other slots`).toBe(true);
			expect(fixes(state, ['dfr', 'fr']), `${name} isn't a case`).toBe(false);
		}
	});

	it('covers every place the pair can be, on top or in its slot', () => {
		// The corner in one of 5 places, 3 ways round; the edge in one of 5,
		// 2 ways round: 150, one of them solved.
		const seen = new Map<string, string>();
		for (const [name, state] of cases) {
			const own = new Set(
				TOP_TURNS.map((u) => {
					const t = turned(state, u);
					return `${t.apply('dfr')} ${t.apply('fr')}`;
				})
			);
			for (const key of own) {
				expect(seen.get(key), `${name} is the same case as ${seen.get(key)}`).toBeUndefined();
				seen.set(key, name);
			}
		}
		expect(seen.size).toBe(149);
	});

	it('pairs solves every case, whichever slot it is in and however the top is turned', () => {
		for (const [name, state] of cases) {
			const own = faceTurns(engineMoves(valueMoves('f2l', name)));
			for (const u of TOP_TURNS) {
				for (const y of CUBE_TURNS) {
					const { state: end, moves } = solve('f2l.pairs', turned(state, `${u} ${y}`.trim()));
					expect(fixes(end, F2L), `${name} after ${u} ${y}`).toBe(true);
					expect(faceTurns(moves), name).toBeLessThanOrEqual(own + 1);
				}
			}
		}
	});

	it('cross and pairs solve the first two layers of random scrambles', () => {
		for (const [i, start] of scrambles(41, 200).entries()) {
			const cross = solve('f2l.cross', start);
			expect(fixes(cross.state, D_EDGES), `cross ${i}`).toBe(true);
			const pairs = solve('f2l.pairs', cross.state);
			expect(fixes(pairs.state, F2L), `pairs ${i}`).toBe(true);
		}
	});

	it('the cross takes each edge home in four turns at most', () => {
		let most = 0;
		for (const start of scrambles(8, 200)) {
			most = Math.max(most, faceTurns(solve('f2l.cross', start).moves));
		}
		expect(most).toBeLessThanOrEqual(16);
	});
});

// Roux's corners (cmll.rbk) and ZZ's (coll.rbk) are the same 42 cases, with
// the same names; COLL's sequences also keep the top edges facing up.
describe.each(['cmll', 'coll'])('%s.rbk', (module) => {
	// The 42 cases, by group, and how many corners of a group's cases face up.
	const GROUPS: [number, string[]][] = [
		[4, ['oAdjacentSwap', 'oDiagonalSwap']],
		[0, ['hColumns', 'hRows', 'hColumn', 'hRow']],
		[
			0,
			['piRightBar', 'piBackSlash', 'piXCheckerboard', 'piForwardSlash', 'piColumns', 'piLeftBar']
		],
		[2, ['uForwardSlash', 'uBackSlash', 'uFrontRow', 'uRows', 'uXCheckerboard', 'uBackRow']],
		[2, ['tLeftBar', 'tRightBar', 'tRows', 'tFrontRow', 'tBackRow', 'tColumns']],
		[1, ['sLeftBar', 'sXCheckerboard', 'sForwardSlash', 'sColumns', 'sRightBar', 'sBackSlash']],
		[
			1,
			['asRightBar', 'asColumns', 'asBackSlash', 'asXCheckerboard', 'asForwardSlash', 'asLeftBar']
		],
		[2, ['lMirror', 'lInverse', 'lPure', 'lFrontCommutator', 'lDiag', 'lBackCommutator']]
	];
	const names = GROUPS.flatMap(([, group]) => group);
	const corners = (state: Permutation): string => {
		const from = state.inverse();
		return TOP_CORNERS.map((p) => from.apply(p)).join(' ');
	};
	// Every cube a sequence solves the corners of: its own case, with the top
	// turned any way before and after.
	const states = (name: string): Permutation[] => {
		const undo = invertMoves(engineMoves(valueMoves(module, name)));
		return TOP_TURNS.flatMap((before) =>
			TOP_TURNS.map((after) =>
				relativeToCenters(turned(applyMoves(turned(SOLVED, before), undo), after))
			)
		);
	};

	it('has 42 sequences, each keeping the first two layers', () => {
		expect(names.length).toBe(42);
		for (const [up, group] of GROUPS) {
			for (const name of group) {
				const state = caseOf(module, name);
				expect(fixes(state, F2L), `${name} keeps the first two layers`).toBe(true);
				expect(fixes(state, TOP_CORNERS), `${name} isn't a case`).toBe(false);
				const facingUp = TOP_CORNERS.filter((p) => state.apply(p).startsWith('u')).length;
				expect(facingUp, `${name}: corners facing up`).toBe(up);
				if (module === 'coll') {
					const edgesUp = TOP_EDGES.every((p) => state.apply(p).startsWith('u'));
					expect(edgesUp, `${name} keeps the top edges facing up`).toBe(true);
				}
			}
		}
	});

	it('covers every way the top corners can be', () => {
		// 4! places times 3^4 / 3 twists: 648, four of them solved but for a
		// turn of the top.
		const seen = new Map<string, string>();
		for (const u of TOP_TURNS) seen.set(corners(turned(SOLVED, u)), 'solved');
		for (const name of names) {
			const own = new Set(states(name).map(corners));
			for (const key of own) {
				expect(seen.get(key), `${name} is the same case as ${seen.get(key)}`).toBeUndefined();
				seen.set(key, name);
			}
		}
		expect(seen.size).toBe(648);
	});

	it('corners solves every case, however the top is turned', () => {
		for (const name of names) {
			const own = faceTurns(engineMoves(valueMoves(module, name)));
			for (const start of states(name)) {
				const { state: end, moves } = solve(`${module}.corners`, start);
				expect(fixes(end, [...F2L, ...TOP_CORNERS]), name).toBe(true);
				expect(faceTurns(moves), name).toBeLessThanOrEqual(own + 1);
			}
		}
		for (const u of TOP_TURNS) {
			const { state: end } = solve(`${module}.corners`, turned(SOLVED, u));
			expect(end.toString(), `solved, after ${u}`).toBe('()');
		}
	});
});

describe('lse.rbk', () => {
	const SIX: Location[] = ['uf', 'ub', 'ul', 'ur', 'df', 'db'];
	// Every cube the last six edges can leave, with the centers and the top
	// corners in line: all that these sequences reach, each of which turns
	// only M and U and leaves the centers and corners as they were.
	const all = new Map<string, Permutation>([['()', SOLVED]]);
	const steps = ["M U M' U'", "U M U' M'", "M U2 M' U2", "M2 U M2 U'", "M' U M U'"].map((text) =>
		parseMoves(text)
	);
	for (let frontier = [SOLVED]; frontier.length > 0;) {
		const next: Permutation[] = [];
		for (const state of frontier) {
			for (const step of steps) {
				const reached = applyMoves(state, step);
				const key = reached.toString();
				if (!all.has(key)) {
					all.set(key, reached);
					next.push(reached);
				}
			}
		}
		frontier = next;
	}
	const good = (state: Permutation): boolean => {
		const from = state.inverse();
		return SIX.every((p) => /^[ud]/.test(from.apply(p)));
	};
	const others: Location[] = [...F2L.filter((p) => p !== 'df' && p !== 'db'), ...TOP_CORNERS];
	const onlyMU = (moves: Move[]): boolean => moves.every((m) => m.name === 'M' || m.name === 'U');

	it('starts from any of the 11,520 ways the six edges can be', () => {
		// 6! / 2 places (the corners are in place, so an even number of
		// swaps) times 2^6 / 2 flips.
		expect(all.size).toBe(11520);
		for (const state of all.values()) expect(fixes(state, [...others, ...CENTERS])).toBe(true);
	});

	it('orient, sides, and middle solve every one of them, turning only M and U', () => {
		const oriented = new Map<string, Permutation>();
		for (const start of all.values()) {
			const { state: end, moves } = solve('lse.orient', start);
			expect(good(end)).toBe(true);
			expect(fixes(end, others)).toBe(true);
			expect(onlyMU(moves)).toBe(true);
			expect(faceTurns(moves)).toBeLessThanOrEqual(11);
			oriented.set(end.toString(), end);
		}
		expect(oriented.size).toBe(360);

		const placed = new Map<string, Permutation>();
		for (const start of oriented.values()) {
			const { state: end, moves } = solve('lse.sides', start);
			expect(good(end)).toBe(true);
			expect(fixes(end, [...others, 'ul', 'ur'])).toBe(true);
			expect(onlyMU(moves)).toBe(true);
			expect(faceTurns(moves)).toBeLessThanOrEqual(7);
			placed.set(end.toString(), end);
		}
		expect(placed.size).toBe(12);

		for (const start of placed.values()) {
			const { state: end, moves } = solve('lse.middle', start);
			expect(end.toString()).toBe('()');
			expect(onlyMU(moves)).toBe(true);
			expect(faceTurns(moves)).toBeLessThanOrEqual(7);
		}
	}, 60_000);
});

// The twelve edge places, each spelled from the sticker ZZ judges an edge
// by: the one on top or bottom or, in the middle layer, on the front or
// back.
const EDGE_PLACES: Location[] = [
	'uf',
	'ur',
	'ub',
	'ul',
	'df',
	'dr',
	'db',
	'dl',
	'fr',
	'fl',
	'br',
	'bl'
];

// Which edges are bad, as ZZ counts them: a 0 or 1 for each place.  An edge
// is good when the sticker it is judged by is the one its place is judged
// by: its top or bottom color or, for a middle layer edge, its front or
// back color.
function badEdges(state: Permutation): string {
	const from = state.inverse();
	return EDGE_PLACES.map((place) => {
		const [shown, other] = from.apply(place);
		const bad =
			'lr'.includes(shown ?? '') || ('fb'.includes(shown ?? '') && 'ud'.includes(other ?? ''));
		return bad ? '1' : '0';
	}).join('');
}
const ALL_GOOD = '000000000000';

describe('eocross.rbk', () => {
	// A cube for every pattern of bad edges: an even number of the twelve.
	const patterns = new Map<string, Permutation>([[ALL_GOOD, SOLVED]]);
	let frontier = [SOLVED];
	while (frontier.length > 0) {
		const next: Permutation[] = [];
		for (const state of frontier) {
			for (const name of FACES) {
				for (const turns of [1, 2, 3] as Turns[]) {
					const after = applyMoves(state, [{ name, turns }]);
					const key = badEdges(after);
					if (!patterns.has(key)) {
						patterns.set(key, after);
						next.push(after);
					}
				}
			}
		}
		frontier = next;
	}

	it('orient makes every edge good, from each of the 2048 patterns of bad edges', () => {
		expect(patterns.size).toBe(2048);
		let most = 0;
		let total = 0;
		for (const [pattern, start] of patterns) {
			const { state: end, moves } = solve('eocross.orient', start);
			expect(badEdges(end), pattern).toBe(ALL_GOOD);
			most = Math.max(most, faceTurns(moves));
			total += faceTurns(moves);
		}
		console.log(`EO: ${(total / patterns.size).toFixed(2)} turns on average, ${most} at most`);
		expect(most).toBeLessThanOrEqual(15);
	}, 60_000);

	it('cross solves the bottom edges and keeps every edge good', () => {
		let most = 0;
		for (const [i, start] of scrambles(2006, 200).entries()) {
			const eo = solve('eocross.orient', start);
			const { state: end, moves } = solve('eocross.cross', eo.state);
			expect(fixes(end, D_EDGES), `cross ${i}`).toBe(true);
			expect(badEdges(end), `cross ${i}`).toBe(ALL_GOOD);
			// No quarter turn of the front or back.
			const flips = moves.filter((m) => 'FB'.includes(m.name) && m.turns !== 2);
			expect(flips, `cross ${i}`).toEqual([]);
			most = Math.max(most, faceTurns(moves));
		}
		expect(most).toBeLessThanOrEqual(16);
	});
});

// A sequence in a mirror, left for right.
function mirrored(moves: Move[]): Move[] {
	return moves.map((m) => ({
		name: m.name === 'R' ? 'L' : m.name === 'L' ? 'R' : m.name,
		turns: (4 - m.turns) as Turns
	}));
}

describe('zzf2l.rbk', () => {
	const names = numbered('pair', 20);
	const cases = new Map(names.map((name) => [name, caseOf('zzf2l', name)]));
	const others = [...D_EDGES, ...SLOTS.slice(1).flat()];

	it('has 20 sequences in R and U, each solving the front right pair and keeping the rest', () => {
		for (const [name, state] of cases) {
			const moves = engineMoves(valueMoves('zzf2l', name));
			expect(
				moves.every((m) => 'RU'.includes(m.name)),
				`${name} turns only R and U`
			).toBe(true);
			expect(fixes(state, others), `${name} keeps the cross and the other slots`).toBe(true);
			expect(fixes(state, ['dfr', 'fr']), `${name} isn't a case`).toBe(false);
		}
	});

	it('covers every place the pair can be, on top or in its slot, with a good edge', () => {
		// The corner in one of 5 places, 3 ways round; the edge in one of 5,
		// the one way round that is good: 75, one of them solved.
		const seen = new Map<string, string>();
		for (const [name, state] of cases) {
			expect(badEdges(state), name).toBe(ALL_GOOD);
			const own = new Set(
				TOP_TURNS.map((u) => {
					const t = turned(state, u);
					return `${t.apply('dfr')} ${t.apply('fr')}`;
				})
			);
			for (const key of own) {
				expect(seen.get(key), `${name} is the same case as ${seen.get(key)}`).toBeUndefined();
				seen.set(key, name);
			}
		}
		expect(seen.size).toBe(74);
	});

	it('pairs solves every case, right or left, front or back, however the top is turned', () => {
		for (const name of names) {
			const sequence = engineMoves(valueMoves('zzf2l', name));
			const own = faceTurns(sequence);
			const right = permutationOf(invertMoves(sequence));
			const left = permutationOf(invertMoves(mirrored(sequence)));
			for (const [side, state] of [
				['right', right],
				['left', left]
			] as const) {
				for (const u of TOP_TURNS) {
					for (const y of ['', 'y2']) {
						const start = turned(state, `${u} ${y}`.trim());
						const { state: end, moves } = solve('zzf2l.pairs', start);
						expect(fixes(end, F2L), `${name} ${side} after ${u} ${y}`).toBe(true);
						expect(faceTurns(moves), `${name} ${side}`).toBeLessThanOrEqual(own + 1);
					}
				}
			}
		}
	});

	it('after the cross, solves the first two layers with R, U and L, keeping every edge good', () => {
		for (const [i, start] of scrambles(20, 200).entries()) {
			const eo = solve('eocross.orient', start);
			const cross = solve('eocross.cross', eo.state);
			const { state: end, moves } = solve('zzf2l.pairs', cross.state);
			expect(fixes(end, F2L), `pairs ${i}`).toBe(true);
			expect(badEdges(end), `pairs ${i}`).toBe(ALL_GOOD);
			expect(
				moves.every((m) => 'RUL'.includes(m.name)),
				`pairs ${i}: only R, U and L`
			).toBe(true);
			// So the top edges already face up.
			expect(
				TOP_EDGES.every((p) => end.apply(p).startsWith('u')),
				`pairs ${i}`
			).toBe(true);
		}
	});
});

describe('the methods', () => {
	const mean = (name: string, starts: Permutation[]): number => {
		const file = FILES.get(name);
		if (file === undefined) throw new Error(name);
		let total = 0;
		for (const [i, start] of starts.entries()) {
			const result = runMain(file, start, undefined, FILES);
			const shown = physicalMoves(result.events);
			// The moves shown solve the cube (as it's shown, never turned).
			expect(relativeToCenters(applyMoves(start, shown)).toString(), `${name} ${i}`).toBe('()');
			total += faceTurns(shown);
		}
		return total / starts.length;
	};

	it('solve random scrambles, full CFOP, Roux and ZZ in the fewest turns', () => {
		const starts = scrambles(1982, 100);
		const full = mean('cfopFull', starts);
		const fourLook = mean('cfop4look', starts);
		const roux = mean('roux', starts);
		const zz = mean('zz', starts);
		const basic = mean('basic', starts);
		console.log(
			`100 scrambles, face turns on average: cfopFull ${full}, roux ${roux}, zz ${zz}, cfop4look ${fourLook}, basic ${basic}`
		);
		expect(full).toBeLessThan(fourLook);
		expect(roux).toBeLessThan(fourLook);
		expect(zz).toBeLessThan(fourLook);
		expect(fourLook).toBeLessThan(basic);
		expect(full).toBeLessThan(72);
		expect(roux).toBeLessThan(72);
		expect(zz).toBeLessThan(72);
	}, 30_000);

	it('roux builds its two blocks on random scrambles', () => {
		const blocks: Location[] = ['dl', 'fl', 'bl', 'dlf', 'dbl', 'dr', 'fr', 'br', 'dfr', 'drb'];
		for (const [i, start] of scrambles(2003, 100).entries()) {
			const { state: end } = solve('roux.blocks', start);
			expect(fixes(end, blocks), `blocks ${i}`).toBe(true);
		}
	});

	it('do nothing to a solved cube', () => {
		for (const name of ['cfopFull', 'cfop4look', 'roux', 'zz']) {
			const file = FILES.get(name);
			if (file === undefined) throw new Error(name);
			expect(physicalMoves(runMain(file, SOLVED, undefined, FILES).events)).toEqual([]);
		}
	});
});
