// Conformance: the simulator's solvers, now the Rubikon programs basic.rbk
// and singmaster.rbk (solvers.ts), make the moves the solvers they replaced
// made.  Those were TypeScript, the Singmaster one ported from the 2003
// JavaScript; they were removed in 3.6.  Three recordings say what they
// did:
//
//   singmaster-2003.json   the 2003 program's own solutions of 45 scrambles
//   solvers-golden.json    both TypeScript solvers' histories for 60
//                          scrambles each, 20 of them with slice and whole
//                          cube turns
//   conformance-500.json   a hash of each TypeScript solver's moves, stage
//                          by stage, for 500 scrambles (made with this
//                          test's code in 3.5, the last version with both)
//
// The old solvers and the programs hold the cube differently along the way
// (y turns), so the moves are compared as they turn the cube as it's shown:
// a whole cube turn changes the frame, and the moves after it are renamed
// to the faces they really turn.  Turns of the same face in a row are
// merged, so "U U" and "U2" agree.

import { describe, expect, it } from 'vitest';
import { renameMove } from './runtime';
import { shortHash } from './racing';
import { SOLVERS } from './solvers';
import { Permutation } from '../cube/permutation';
import {
	applyMoves,
	FACES,
	formatMoves,
	isRotation,
	parseMoves,
	perm,
	permutationOf,
	type Move
} from '../cube/moves';
import { MoveList, type HistoryBlock } from '../cube/move-list';
import type { Turns } from '../cube/types';
import reference2003 from '../cube/fixtures/singmaster-2003.json';
import golden from '../cube/fixtures/solvers-golden.json';
import hashes from '../cube/fixtures/conformance-500.json';

// The old solvers' block names, as the programs' descriptions.
const STAGE_NAMES: Record<string, string> = {
	'Basic Modern Solution': 'The Basic Modern Solution',
	'First Face (White)': 'First Face',
	'David Singmaster Solution': "David Singmaster's solution (1981)"
};

// A helper in basic.rbk, not a stage: its moves belong to the stage that
// called it.
const LIFT = 'Lift a piece to the top';

// A move, and the innermost stage it was made in.
interface Made {
	stage: string;
	move: Move;
}

// A recorded history block: its name, and its moves (text), notes, and
// blocks, in order.
interface Recorded {
	name: string;
	items: (string | Recorded | { note: unknown })[];
}

// The moves of a history, as recorded (moves as text) or as a move list
// gives it.
function madeIn(blocks: readonly (Recorded | HistoryBlock)[], outer = ''): Made[] {
	return blocks.flatMap((block): Made[] => {
		const stage = block.name === LIFT ? outer : (STAGE_NAMES[block.name] ?? block.name);
		return block.items.flatMap((item): Made[] => {
			if (typeof item === 'string') {
				return parseMoves(item).map((move) => ({ stage, move }));
			}
			if (Array.isArray(item)) {
				return item.map(({ name, turns }) => ({ stage, move: { name, turns } }));
			}
			return 'note' in item ? [] : madeIn([item], stage);
		});
	});
}

// A solver's moves for a cube.
function solve(solver: string, start: Permutation): Made[] {
	const found = SOLVERS.find((s) => s.name === solver);
	if (found === undefined) {
		throw new Error(`No solver named ${solver}`);
	}
	const list = new MoveList();
	found.solve(start, list);
	return madeIn(list.history());
}

// Each stage's moves as they turn the cube as shown: whole cube turns
// change the frame (carried from stage to stage), and turns of one face in
// a row are merged.
function shownByStage(made: Made[]): Map<string, Move[]> {
	let frame = Permutation.identity();
	const stages = new Map<string, Move[]>();
	for (const { stage, move } of made) {
		const moves = stages.get(stage) ?? [];
		stages.set(stage, moves);
		if (isRotation(move.name)) {
			frame = frame.compose(perm(move.name, move.turns));
			continue;
		}
		const shown = renameMove(frame, move);
		const last = moves.at(-1);
		if (last?.name === shown.name) {
			const turns = (last.turns + shown.turns) % 4;
			moves.pop();
			if (turns !== 0) {
				moves.push({ name: shown.name, turns: turns as Turns });
			}
		} else {
			moves.push(shown);
		}
	}
	for (const [stage, moves] of stages) {
		if (moves.length === 0) {
			stages.delete(stage);
		}
	}
	return stages;
}

// The stages with their moves, as text: a line for each, in order of name.
function stagesText(stages: Map<string, Move[]>): string {
	return [...stages]
		.map(([stage, moves]) => `${stage}: ${formatMoves(moves)}`)
		.sort()
		.join('\n');
}

const allMoves = (stages: Map<string, Move[]>): Move[] => [...stages.values()].flat();

// A seeded random number generator (mulberry32).
function random(seed: number): () => number {
	let a = seed;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function scramble(rand: () => number): Permutation {
	const moves: Move[] = Array.from({ length: 30 }, () => ({
		name: FACES[Math.floor(rand() * FACES.length)] ?? 'U',
		turns: (1 + Math.floor(rand() * 3)) as Turns
	}));
	return permutationOf(moves);
}

describe('singmaster.rbk makes the moves of the 2003 program', () => {
	it('stage by stage, for each scramble recorded in 2003', () => {
		let compared = 0;
		for (const { scramble: text, moves, blocks } of reference2003) {
			// The recording is in quarter turns, with each block's first and
			// last positions: a move is in the last block listed that holds
			// it.
			const recorded: Made[] = parseMoves(moves).map((move, i) => {
				const block = blocks.findLast(
					([, start, end]) => Number(start) <= i && (end === null || i < Number(end))
				);
				const name = String(block?.[0]);
				return { stage: STAGE_NAMES[name] ?? name, move };
			});
			const start = permutationOf(parseMoves(text));
			const then = shownByStage(recorded);
			const now = shownByStage(solve('Singmaster', start));
			expect(stagesText(now), text).toBe(stagesText(then));
			expect(applyMoves(start, allMoves(now)).toString(), text).toBe('()');
			compared += allMoves(then).length;
		}
		expect(reference2003.length).toBe(45);
		expect(compared).toBeGreaterThan(45 * 60);
	});
});

describe('the solvers make the moves the TypeScript solvers recorded', () => {
	it('stage by stage, placing the centers first', () => {
		let compared = 0;
		for (const { solver, scramble: text, history } of golden) {
			const start = permutationOf(parseMoves(text));
			const then = shownByStage(madeIn(history as Recorded[]));
			const now = shownByStage(solve(solver, start));
			expect(stagesText(now), `${solver}: ${text}`).toBe(stagesText(then));
			// The cube ends as it began: solved, and held the same way.
			expect(applyMoves(start, allMoves(now)).toString(), `${solver}: ${text}`).toBe('()');
			compared += allMoves(then).length;
		}
		expect(golden.length).toBe(120);
		expect(compared).toBeGreaterThan(120 * 100);
	});
});

// The two solvers that were TypeScript (the speedcubing methods never
// were).
describe.each(['Singmaster', 'Basic Modern Solution'])(
	'%s conforms to the TypeScript solver',
	(solver) => {
		it('makes the same moves, stage by stage, on 500 scrambles', () => {
			const expected = (hashes as Record<string, string[]>)[solver] ?? [];
			expect(expected.length).toBe(500);
			const rand = random(2026);
			const differences: string[] = [];
			for (let i = 0; i < 500; i++) {
				const start = scramble(rand);
				const now = shownByStage(solve(solver, start));
				const text = stagesText(now);
				if (shortHash(text) !== expected[i]) {
					differences.push(`scramble ${i} (${start}):\n${text}`);
				}
				expect(applyMoves(start, allMoves(now)).toString()).toBe('()');
			}
			expect(differences.slice(0, 3).join('\n'), `${differences.length} differences`).toBe('');
		}, 60_000);
	}
);
