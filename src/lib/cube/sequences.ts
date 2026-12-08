// The Basic Modern Solution's sequences, from Mike's notes, as the page's
// method section shows them.  (rubikon/basic.rbk, which solves the cube
// with them, builds the same moves from commutators and mirrors;
// rubikon/moves.spec.ts checks the two agree.)

import { alg, type Move } from './moves';

export const SEQUENCES = {
	insertRight: alg("U R U' R' U' F' U F"),
	insertLeft: alg("U' L' U L U F U' F'"),
	topCross: alg("F R U R' U' F'"),
	swapEdges: alg("R U R' U R U2 R' U"),
	cycleCorners: alg("U R U' L' U R' U' L"),
	cycleCornersBack: alg("U' L' U R U' L U R'"),
	twistCorner: alg("R' D' R D R' D' R D"),
	twistCornerBack: alg("D' R' D R D' R' D R")
} as const satisfies Record<string, Move[]>;
