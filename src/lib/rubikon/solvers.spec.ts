// The simulator's solvers: Rubikon programs, run on the cube as it is.
// (conformance.spec.ts checks the moves they make.)

import { describe, expect, it } from 'vitest';
import { SOLVERS } from './solvers';
import { SOLVER_NAMES } from './solver-names';
import { ProgramError } from './playground';
import { Permutation } from '../cube/permutation';
import { alg, applyMoves, FACES, MOVE_NAMES, permutationOf, type Move } from '../cube/moves';
import { MoveList } from '../cube/move-list';
import type { MoveName, Turns } from '../cube/types';

function random(seed: number): () => number {
	return (): number => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

// A random scramble of moves with the given names.
function randomMoves(rand: () => number, names: readonly MoveName[], length: number): Move[] {
	return Array.from({ length }, (): Move => ({
		name: names[Math.floor(rand() * names.length)] ?? 'U',
		turns: (1 + Math.floor(rand() * 3)) as Turns
	}));
}

function solve(solver: string, start: Permutation): MoveList {
	const found = SOLVERS.find((s) => s.name === solver);
	if (found === undefined) {
		throw new Error(`No solver named ${solver}`);
	}
	const list = new MoveList();
	found.solve(start, list);
	return list;
}

describe('the solvers', () => {
	it('are the ones the page lists: the two it always had, then the speedcubing methods', () => {
		expect(SOLVERS.map((s) => s.name)).toEqual([
			'Singmaster',
			'Basic Modern Solution',
			'CFOP (four-look last layer)',
			'CFOP',
			'Roux',
			'ZZ'
		]);
		expect(SOLVERS.map((s) => s.name)).toEqual([...SOLVER_NAMES]);
	});

	it("are named as their programs' main algos are, where the history shows it", () => {
		const start = permutationOf(alg("R U F' L2 D B' R2 U'"));
		for (const name of ['CFOP (four-look last layer)', 'CFOP', 'Roux', 'ZZ']) {
			expect(solve(name, start).blocks[1]?.name).toBe(name);
		}
	});

	it('end with the cube held as it began, the speedcubing methods too', () => {
		// Face turns only: nothing for Place Centers to do, so this is the
		// programs' own doing (Roux turns the middle slice, and the
		// last-layer sequences turn slices and two layers at once).
		const rand = random(5);
		for (const { name } of SOLVERS) {
			for (let i = 0; i < 100; i++) {
				const start = permutationOf(randomMoves(rand, FACES, 30));
				const list = solve(name, start);
				expect(list.blocks.map((b) => b.name)).not.toContain('Place Centers');
				expect(applyMoves(start, list.moves).isIdentity(), `${name}, scramble ${i}`).toBe(true);
			}
		}
	});

	it('solve scrambles with slices and whole cube turns, ending as first held', () => {
		const rand = random(7);
		for (const { name } of SOLVERS) {
			for (let i = 0; i < 200; i++) {
				const start = permutationOf(randomMoves(rand, MOVE_NAMES, 30));
				const list = solve(name, start);
				// Solved, with every center where it was first shown.
				expect(applyMoves(start, list.moves).isIdentity(), `${name}, scramble ${i}`).toBe(true);
			}
		}
	});

	it('queue the moves they record in the history', () => {
		const list = solve('Singmaster', permutationOf(alg("R U F' L2 D B' R2 U'")));
		expect(list.pending).toEqual(list.moves);
		expect(list.moves.length).toBeGreaterThan(50);
	});

	it('name each stage in the history', () => {
		const start = permutationOf(alg("R U F' L2 D B' R2 U'"));
		expect(solve('Singmaster', start).blocks.map((b) => b.name)).toEqual([
			'Move History',
			"David Singmaster's solution (1981)",
			'Solve U Edges',
			'Solve U Corners',
			'Solve Middle Edges',
			'Orient D Edges',
			'Place D Edges',
			'Place D Corners',
			'Orient D Corners'
		]);
		// A stage with nothing to do is a note, not a block: look at a few
		// cubes.
		const rand = random(3);
		const names = new Set<string>();
		for (let i = 0; i < 5; i++) {
			const cube = permutationOf(randomMoves(rand, MOVE_NAMES, 30));
			for (const block of solve('Basic Modern Solution', cube).blocks) names.add(block.name);
		}
		expect([...names].sort()).toEqual([
			'Bottom Corners',
			'Bottom Edges',
			'First Face',
			'Lift a piece to the top',
			'Middle',
			'Move History',
			'Place Centers',
			'The Basic Modern Solution',
			'Top Corners',
			'Top Cross',
			'Top Edges',
			'Twist Corners'
		]);
	});

	it('put the centers back first, with turns of the slices', () => {
		const list = solve('Basic Modern Solution', permutationOf(alg('R M E')));
		const [, centers] = list.blocks;
		expect(centers?.name).toBe('Place Centers');
		expect(
			list.moves.slice(centers?.start, centers?.end).every((m) => 'MES'.includes(m.name))
		).toBe(true);
	});

	it('leave a solved cube alone', () => {
		for (const { name } of SOLVERS) {
			expect(solve(name, new Permutation()).moves).toEqual([]);
		}
	});

	it("say why, for a cube that can't be solved", () => {
		// One edge flipped: no moves make it.
		const flipped = new Permutation();
		flipped.addMap('uf', 'fu');
		flipped.addMap('fu', 'uf');
		expect(() => solve('Basic Modern Solution', flipped)).toThrow(ProgramError);
		expect(() => solve('Singmaster', flipped)).toThrow(ProgramError);
	});
});
