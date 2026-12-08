// The solvers the simulator offers: Rubikon programs (rubikon/*.rbk), run
// on the cube as it is.  (solver-names.ts lists them for the page, which
// loads this file when Solve is first used.)
//
// The first two were TypeScript once (the Singmaster solver ported from
// the 2003 JavaScript).  conformance.spec.ts checks the programs against
// recordings of what those made.  The others are the methods speedcubers
// use (METHODS.md), as Cube Racing races them.

import type { Cube } from '../cube/types';
import { applyMoves, parseMoves, type Move } from '../cube/moves';
import type { MoveList } from '../cube/move-list';
import { evaluateProgram, runProgram, type EvaluatedProgram } from './playground';
import { RunRecorder } from './record';
import type { SolverName } from './solver-names';
import basicSource from '../../../rubikon/basic.rbk?raw';
import cfopSource from '../../../rubikon/cfop.rbk?raw';
import cfop4lookSource from '../../../rubikon/cfop4look.rbk?raw';
import cfopFullSource from '../../../rubikon/cfopFull.rbk?raw';
import cmllSource from '../../../rubikon/cmll.rbk?raw';
import collSource from '../../../rubikon/coll.rbk?raw';
import eocrossSource from '../../../rubikon/eocross.rbk?raw';
import f2lSource from '../../../rubikon/f2l.rbk?raw';
import lseSource from '../../../rubikon/lse.rbk?raw';
import ollSource from '../../../rubikon/oll.rbk?raw';
import pllSource from '../../../rubikon/pll.rbk?raw';
import rouxSource from '../../../rubikon/roux.rbk?raw';
import singmasterSource from '../../../rubikon/singmaster.rbk?raw';
import zzSource from '../../../rubikon/zz.rbk?raw';
import zzf2lSource from '../../../rubikon/zzf2l.rbk?raw';

export { describeError } from './racing';

export interface Solver {
	name: SolverName;
	description: string;
	// Adds the solution's moves to the list, in blocks, one for each algo.
	// Throws (a ProgramError) if the program can't solve the cube.
	solve(perm: Cube, moveList: MoveList): void;
}

// Sequences of slice moves, shortest first: every arrangement of the
// centers is reached within three.  (The order of the turns is the order
// the 2003 slices were tried in.)
const SLICE_MOVES: Move[][] = ((): Move[][] => {
	const turns = parseMoves("M' E' S' M E S");
	const found: Move[][] = [[]];
	// Extend each sequence in turn; the loop also visits the sequences it
	// adds.
	for (const prefix of found) {
		if (found.length >= 1000) {
			break;
		}
		for (const turn of turns) {
			found.push([...prefix, turn]);
		}
	}
	return found;
})();

// Slice moves (M, E, S) move the centers.  A program doesn't mind (it
// reads the cube by its centers, wherever they are), but it would leave
// the cube solved and held another way up.  So turn the slices to put the
// centers back in place first, and the cube ends as it's first shown.
function placeCenters(perm: Cube, moveList: MoveList): Cube {
	const centered = (p: Cube): boolean => p.apply('u') === 'u' && p.apply('f') === 'f';
	if (centered(perm)) {
		return perm;
	}
	const moves = SLICE_MOVES.find((m) => centered(applyMoves(perm, m)));
	if (moves === undefined) {
		throw new Error(`Can't place the centers: ${perm}`);
	}
	const block = moveList.openBlock('Place Centers');
	moveList.add(moves);
	block.close();
	return applyMoves(perm, moves);
}

// The programs' modules, by name.
const MODULES: Record<string, string> = {
	cfop: cfopSource,
	cmll: cmllSource,
	coll: collSource,
	eocross: eocrossSource,
	f2l: f2lSource,
	lse: lseSource,
	oll: ollSource,
	pll: pllSource,
	zzf2l: zzf2lSource
};

// A solver that runs a program's algo main.  The program is evaluated the
// first time it's used.
function solver(name: SolverName, description: string, source: string): Solver {
	let program: EvaluatedProgram | undefined;
	return {
		name,
		description,
		solve(perm, moveList): void {
			program ??= evaluateProgram(source, (module) =>
				Object.hasOwn(MODULES, module) ? MODULES[module] : undefined
			);
			const start = placeCenters(perm, moveList);
			const recorder = new RunRecorder(moveList);
			try {
				runProgram(program, start, recorder.listener);
			} finally {
				recorder.finish();
			}
		}
	};
}

export const SOLVERS: Solver[] = [
	solver(
		'Singmaster',
		"David Singmaster's layer-by-layer solution, from Notes on Rubik's Magic Cube (1981), as programmed in 2003.",
		singmasterSource
	),
	solver(
		'Basic Modern Solution',
		'The simple, basic modern layer-by-layer solution, as Mike learned it: first face, middle layer, then the top.',
		basicSource
	),
	solver(
		'CFOP (four-look last layer)',
		'CFOP as beginners learn it: the cross, the first two layers in pairs, then the last layer in four looks.',
		cfop4lookSource
	),
	solver(
		'CFOP',
		'The method most speedcubers use: the cross, the first two layers in pairs, then the last layer in two looks (OLL, PLL).',
		cfopFullSource
	),
	solver(
		'Roux',
		'Two blocks, the top corners at once (CMLL), then the last six edges with the middle slice and the top.',
		rouxSource
	),
	solver(
		'ZZ',
		'Orient every edge and solve the cross, pair up the first two layers, then the top corners (COLL) and edges.',
		zzSource
	)
];
