// The speedcubing methods in rubikon/ (f2l.rbk, oll.rbk, pll.rbk, and the
// methods made of them: cfop4look.rbk, cfopFull.rbk).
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
import { applyMoves, FACES, parseMoves, perm, permutationOf, type Move } from '../cube/moves';
import { MoveList } from '../cube/move-list';
import type { Location, Turns } from '../cube/types';

const SOLVED = Permutation.identity();

function source(name: string): string {
	return readFileSync(new URL(`../../../rubikon/${name}.rbk`, import.meta.url), 'utf8');
}

const NAMES = ['cfop', 'basic', 'f2l', 'oll', 'pll', 'cfop4look', 'cfopFull'] as const;
const SOURCES = new Map(NAMES.map((name) => [name as string, source(name)]));
const FILES = new Map<string, RubikonFile>(
	[...SOURCES].map(([name, text]) => [name, parseRubikon(text)])
);

// Each module's own definitions, by name.
const EXPORTS = new Map<string, ReadonlyMap<string, Value>>();
for (const name of ['cfop', 'f2l', 'oll', 'pll']) {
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
	const main = parseRubikon(`import f2l\nimport oll\nimport pll\nalgo main { do ${algo} }`);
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

describe('the CFOP methods', () => {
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

	it('solve random scrambles, full CFOP in the fewest turns', () => {
		const starts = scrambles(1982, 100);
		const full = mean('cfopFull', starts);
		const fourLook = mean('cfop4look', starts);
		const basic = mean('basic', starts);
		console.log(
			`100 scrambles, face turns on average: cfopFull ${full}, cfop4look ${fourLook}, basic ${basic}`
		);
		expect(full).toBeLessThan(fourLook);
		expect(fourLook).toBeLessThan(basic);
		expect(full).toBeLessThan(72);
	});

	it('do nothing to a solved cube', () => {
		for (const name of ['cfopFull', 'cfop4look']) {
			const file = FILES.get(name);
			if (file === undefined) throw new Error(name);
			expect(physicalMoves(runMain(file, SOLVED, undefined, FILES).events)).toEqual([]);
		}
	});
});
