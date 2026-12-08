import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseRubikon } from './parse';
import type { Algo, Cond, RubikonFile, Statement } from './ast';
import type { RunEvent } from './events';
import { evaluateCondition } from './conditions';
import { engineMoves, evaluateMoves, type Moves } from './moves';
import {
	evaluateLets,
	evaluateModule,
	physicalMoves,
	renameMove,
	run,
	runMain,
	RubikonRuntimeError,
	searchCandidates,
	type RunOptions,
	type RunResult
} from './runtime';
import { RubikonError, type Env } from './values';
import { Permutation } from '../cube/permutation';
import {
	applyMoves,
	FACES,
	formatMoves,
	parseMoves,
	perm,
	permutationOf,
	type Move
} from '../cube/moves';
import { MoveList } from '../cube/move-list';
import { Beginner } from '../cube/beginner';
import type { MoveName, Turns } from '../cube/types';

const SOLVED = Permutation.identity();

function after(moves: string): Permutation {
	return permutationOf(parseMoves(moves));
}

// The condition `algo goal <source> { }` has.
function condition(source: string): Cond {
	const def = parseRubikon(`algo goal ${source} { }`).defs[0];
	if (def?.kind !== 'algo' || def.goal === null) {
		throw new Error(`No goal: ${source}`);
	}
	return def.goal;
}

function rbk(name: string): RubikonFile {
	return parseRubikon(
		readFileSync(new URL(`../../../rubikon/${name}.rbk`, import.meta.url), 'utf8')
	);
}

const cfopFile = rbk('cfop');
const basicFile = rbk('basic');
const MODULES = new Map([['cfop', cfopFile]]);

// Run a file (its algo main) on a cube.
function runFile(source: string, state = SOLVED, options?: RunOptions): RunResult {
	return runMain(parseRubikon(source), state, undefined, MODULES, options);
}

// Run `algo main { <body> }`, after other definitions.
function runBody(body: string, state = SOLVED, defs = '', options?: RunOptions): RunResult {
	return runFile(`${defs}\nalgo main { ${body} }`, state, options);
}

// Every move made, as written (frame changes included).
function made(result: RunResult): string {
	return formatMoves(result.events.flatMap((e) => (e.kind === 'move' ? [e.move.move] : [])));
}

// The run's events, briefly: "enter main", "R", "y (frame)", …
function brief(events: readonly RunEvent[]): string[] {
	return events.map((e) => {
		switch (e.kind) {
			case 'move':
				return formatMoves([e.move.move]) + (e.move.visible ? '' : ' (frame)');
			case 'enter':
			case 'bypass':
				return `${e.kind} ${e.description ?? e.name ?? '?'}`;
			case 'leave':
				return 'leave';
			case 'trace':
				return `trace ${e.text}`;
		}
	});
}

function runError(f: () => unknown): RubikonError {
	try {
		f();
	} catch (e) {
		if (e instanceof RubikonError) {
			return e;
		}
		throw e;
	}
	throw new Error('no error');
}

function random(seed: number): () => number {
	return (): number => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function pick<T>(items: readonly T[], r: number): T {
	const item = items[Math.floor(r * items.length)];
	if (item === undefined) {
		throw new Error(`No item at ${r}`);
	}
	return item;
}

const TURNS: readonly Turns[] = [1, 2, 3];

function randomMoves(rand: () => number, names: readonly MoveName[], length: number): Move[] {
	return Array.from({ length }, (): Move => ({
		name: pick(names, rand()),
		turns: pick(TURNS, rand())
	}));
}

describe('statements', () => {
	it('lets and does moves', () => {
		const result = runBody("let t = R U  do t t'  do F2");
		expect(made(result)).toBe("R U U' R' F2");
		expect(result.state.equals(after('F2'))).toBe(true);
	});

	it('binds values of every kind with let', () => {
		const result = runBody(`
			let p = /df/r
			let here = uf
			let c = (uf ur ub)
			let bottom = df dr db dl
			let ok = solved(bottom)
			trace("{p} {here} {c} {bottom} {ok} {cube}")`);
		expect(brief(result.events)).toContain('trace /df/r uf (uf ur ub) df dr db dl true ()');
	});

	it('runs algos with parameters', () => {
		const defs = `algo lift(p: Pattern) "Lift" {
			match {
				case df is p -> do F2
				case dr is p -> do R2
				otherwise -> ()
			}
		}`;
		expect(made(runBody('do lift(/df/r)', SOLVED, defs))).toBe('F2');
		expect(made(runBody('do lift(/dr/r)', SOLVED, defs))).toBe('R2');
		expect(made(runBody('do lift(/ur/)', SOLVED, defs))).toBe('');
		expect(brief(runBody('do R lift(/df/r) U', SOLVED, defs).events)).toEqual([
			'enter main',
			'R',
			'enter Lift',
			'F2',
			'leave',
			'U',
			'leave'
		]);
		expect(runError(() => runBody('do lift(uf)', SOLVED, defs)).message).toBe(
			'8:21: p should be Pattern, not a location'
		);
		expect(runError(() => runBody('do lift', SOLVED, defs)).message).toMatch(
			/lift takes 1 argument, not 0/
		);
	});

	it('does the first case that holds, or otherwise', () => {
		const match = `match {
			case uf is /ur/ -> do U
			case solved(uf) -> do R
			case solved(uf) -> do L
			otherwise -> do D
		}`;
		expect(made(runBody(match))).toBe('R');
		expect(made(runBody(match, after('U')))).toBe('U');
		expect(made(runBody(match, after('F')))).toBe('D');
		expect(made(runBody('match { case solved(uf) -> () }'))).toBe('');
	});

	it('stops when no case holds and there is no otherwise', () => {
		const error = runError(() => runBody('match { case uf is /ur/ -> do U }'));
		expect(error).toBeInstanceOf(RubikonRuntimeError);
		expect(error.message).toBe('2:13: No case matches, and there is no otherwise');
	});

	it('runs if, else if, and else', () => {
		const source = 'if solved(uf) { do R } else if solved(ur) { do U } else { do F }';
		expect(made(runBody(source))).toBe('R');
		expect(made(runBody(source, after('F')))).toBe('U');
		expect(made(runBody(source, after('F R')))).toBe('F');
	});

	it('runs each four times, turning after each pass', () => {
		// A face turn really turns.
		expect(made(runBody('each U { do R }'))).toBe('R U R U R U R U');
		// A whole cube turn changes the frame: each pass sees another side.
		// After F, fr and fl are out, br and bl are home: each y sees fr, br,
		// bl, then fl.
		const result = runBody(
			'each y { if solved(fr) { trace("home") } else { trace("out") } }',
			after('F')
		);
		expect(brief(result.events)).toEqual([
			'enter main',
			'trace out',
			'y (frame)',
			'trace home',
			'y (frame)',
			'trace home',
			'y (frame)',
			'trace out',
			'y (frame)',
			'leave'
		]);
		expect(runError(() => runBody('each U2 { }')).message).toMatch(/each takes a quarter turn/);
	});

	it('tests until before each pass, and stops when it holds', () => {
		expect(made(runBody('until solved(uf ur) max 3 { do U }', after('U')))).toBe('U U U');
		expect(made(runBody('until solved(uf) max 3 { do U }'))).toBe('');
		const error = runError(() => runBody('until solved(uf) max 2 { do U }', after('U')));
		expect(error.message).toBe('2:13: Still not true after 2 passes (until … max 2)');
	});

	it('runs until goal to the algo’s goal', () => {
		const result = runBody(
			'algo "Top" goal solved(uf ur ub ul) { until goal max 4 { do U } }',
			after('U')
		);
		expect(made(result)).toBe('U U U');
		expect(runError(() => runBody('until goal max 1 { }')).message).toMatch(/without a goal/);
	});
});

describe('using', () => {
	const turns = (source: string): string[] => {
		const file = parseRubikon(`algo main { using ${source} { } }`);
		const main = file.defs[0] as Algo;
		const s = main.body[0];
		if (s?.kind !== 'using') {
			throw new Error('no using');
		}
		const generators = s.generators.flatMap((g) => evaluateMoves(g, new Map()));
		return [...searchCandidates(generators)].map((c) => formatMoves(engineMoves(c)) || '()');
	};

	it('tries the fewest turns first', () => {
		expect(turns('U*')).toEqual(['()', 'U', "U'", 'U2']);
		expect(turns("U'*")).toEqual(['()', 'U', "U'", 'U2']);
		expect(turns('U2*')).toEqual(['()', 'U2']);
		// Fewest turns first; among as many, y varies slowest.
		expect(turns('y* U*')).toEqual([
			'()',
			'U',
			"U'",
			'U2',
			'y',
			"y'",
			'y2',
			'y U',
			"y U'",
			'y U2',
			"y' U",
			"y' U'",
			"y' U2",
			'y2 U',
			"y2 U'",
			'y2 U2'
		]);
		// Among as many turns, the generators left to right, each none,
		// clockwise, counterclockwise, then half: y D before U D before U y.
		expect(turns('U* y* D*').slice(10, 25)).toEqual([
			'y D',
			"y D'",
			'y D2',
			"y' D",
			"y' D'",
			"y' D2",
			'y2 D',
			"y2 D'",
			'y2 D2',
			'U D',
			"U D'",
			'U D2',
			'U y',
			"U y'",
			'U y2'
		]);
	});

	it('makes candidates one at a time, so the step limit stops a big search', () => {
		const generators = 'U* D* R* L* F* B* M* E* S* U* D* R* L* F* B* M* E* S*';
		const error = runError(() =>
			runBody(`using ${generators} { case uf is /urf/ -> () }`, SOLVED, '', {
				maxSteps: 1000
			})
		);
		expect(error.message).toMatch(/Too many steps \(more than 1000\)/);
	});

	it('names the turns found, and makes them only where written', () => {
		const search = "using U* as t { case solved(uf ur ub ul) -> do t F t' }";
		// U' is found before U2 or U: the fewest quarter turns, clockwise first.
		expect(made(runBody(search, after('U')))).toBe("U' F U");
		expect(made(runBody(search, after('U2')))).toBe('U2 F U2');
		expect(made(runBody(search))).toBe('F');
	});

	it('without as, makes the turns found before the action', () => {
		const using = 'using U* { case solved(uf ur ub ul) -> do F }';
		expect(made(runBody(using, after('U')))).toBe("U' F");
		expect(made(runBody(using))).toBe('F');
		expect(made(runBody('using U* { case solved(uf ur ub ul) -> () }', after('U2')))).toBe('U2');
	});

	it('tries else using, then otherwise (with no turns)', () => {
		const source = `using U* { case solved(df) -> () }
			else using D* { case solved(df dr) -> do R }`;
		expect(made(runBody(source, after('D')))).toBe("D' R");
		const other = 'using U* as t { case uf is /df/ -> do t  otherwise -> do t L }';
		expect(made(runBody(other))).toBe('L');
		const error = runError(() => runBody('using U* { case uf is /df/ -> () }'));
		expect(error.message).toBe('2:13: using found nothing, and there is no otherwise');
	});

	it('tests cases on the cube after the candidate turns, with cube and funs', () => {
		const defs = 'fun topDone(): Bool { return solved(uf ur ub ul) }';
		const source = 'using U* { case topDone() -> () }';
		expect(made(runBody(source, after('U'), defs))).toBe("U'");
		expect(made(runBody('using U* { case cube == () -> () }', after('U2')))).toBe('U2');
	});

	it('searches whole cube turns as frame changes', () => {
		// After F, the top pieces at the back are untouched: a y turns two of
		// them to the right.
		const result = runBody('using y* { case urf is /urf/ and ur is /ur/ -> () }', after('F'));
		expect(brief(result.events)).toEqual(['enter main', 'y (frame)', 'leave']);
	});
});

describe('fun', () => {
	it('computes values with return', () => {
		const defs = `fun twice(m: Moves): Moves { return m m }
			fun bottom(): Set(Location) { let bot = df dr db dl  return bot }`;
		expect(made(runBody('do twice(R U)', SOLVED, defs))).toBe('R U R U');
		expect(made(runBody('if solved(bottom()) { do F }', SOLVED, defs))).toBe('F');
		expect(made(runBody('fun inner(): Moves { return R } do inner()'))).toBe('R');
	});

	it('never moves the cube', () => {
		expect(runError(() => runBody('fun g(): Moves { do R  return R } do g()')).message).toMatch(
			/A fun cannot move the cube/
		);
		const using = 'fun g(): Moves { using U* { case solved(uf) -> () }  return R } do g()';
		expect(made(runBody(using))).toBe('R');
		expect(runError(() => runBody(using, after('U'))).message).toMatch(
			/A fun cannot move the cube \(using without as\)/
		);
		expect(runError(() => runBody('fun g(): Moves { let m = R } do g()')).message).toMatch(
			/g ended without a return/
		);
		expect(runError(() => runBody('fun g(): Bool { return R } if g() { }')).message).toMatch(
			/g's result should be Bool, not moves/
		);
		expect(runError(() => runBody('return R')).message).toMatch(/return is only for a fun/);
	});
});

describe('algos and goals', () => {
	it('enters and leaves stages, nested, and bypasses goals that hold', () => {
		const result = runBody(
			`algo "Outer" {
				algo "Done" goal solved(uf) { do R }
				algo "Inner" goal solved(dr) { do R' }
			}`,
			after('R')
		);
		expect(brief(result.events)).toEqual([
			'enter main',
			'enter Outer',
			'bypass Done',
			'enter Inner',
			"R'",
			'leave',
			'leave',
			'leave'
		]);
		const enter = result.events.find((e) => e.kind === 'enter' && e.description === 'Inner');
		expect(enter).toMatchObject({ name: null, loc: { line: 4, column: 5 } });
	});

	it('stops when a goal isn’t reached', () => {
		const error = runError(() => runBody('algo "Twist" goal solved(uf) { do F }', after('U')));
		expect(error).toBeInstanceOf(RubikonRuntimeError);
		expect(error.message).toBe('2:31: Goal not reached: Twist');
	});

	it('keeps goals: a later algo must not break them', () => {
		const source = `
			algo "Edge" goal solved(uf) { }
			algo "Break" { do F }`;
		expect(runError(() => runBody(source)).message).toBe('4:4: Break broke the goal of Edge');
		// Broken along the way, but put back by the end: fine.
		expect(made(runBody(`${source.replace('do F', "do F F'")}`))).toBe("F F'");
	});

	it('reads goals in the frame their algo ran in', () => {
		// After B, fr is solved; after a y, the place now at the front right
		// (the old back right) isn't, but the goal still holds where it was set.
		const source = `
			algo "Slot" goal solved(fr) { }
			do y
			algo "Later" { }`;
		const result = runBody(source, after('B'));
		expect(brief(result.events)).toContain('bypass Slot');
		expect(evaluateCondition(condition('solved(fr)'), result.state)).toBe(false);
	});

	it('refuses an algo with parameters inside another', () => {
		expect(runError(() => runBody('algo inner(p: Pattern) { }')).message).toMatch(
			/defined at a file's top level/
		);
	});
});

describe('whole cube turns', () => {
	it('makes frame changes, renamed in the moves shown', () => {
		const result = runBody("do y R y'");
		expect(brief(result.events)).toEqual(['enter main', 'y (frame)', 'R', "y' (frame)", 'leave']);
		// Turned by y, the right face is the one that was at the back.
		expect(formatMoves(physicalMoves(result.events))).toBe('B');
		expect(result.state.equals(after('B'))).toBe(true);
	});

	it('shows turns tagged with show()', () => {
		const result = runBody('do show(y) R');
		expect(brief(result.events)).toEqual(['enter main', 'y', 'R', 'leave']);
		expect(formatMoves(physicalMoves(result.events))).toBe('y R');
	});

	it('renames shown turns after a frame change too', () => {
		const start = after("R U F' D L2 B");
		for (const source of ['do y show(x) R', 'do y show(x) y R', "do x show(y) z R U show(z')"]) {
			const result = runBody(source, start);
			const shown = physicalMoves(result.events);
			const hidden = result.events.flatMap((e) =>
				e.kind === 'move' && !e.move.visible ? [e.move.move] : []
			);
			// The cube as shown, turned by the frame changes, is the cube as held.
			expect(applyMoves(applyMoves(start, shown), hidden).equals(result.state), source).toBe(true);
		}
		// Held after a y, x turns about the axis through the shown B face.
		expect(formatMoves(physicalMoves(runBody('do y show(x)').events))).toBe("z'");
	});

	it('plays a wide turn as one move, renamed after a frame change', () => {
		expect(formatMoves(physicalMoves(runBody('do Rw U').events))).toBe('Rw U');
		// After an unseen y, the right is what was the back.
		expect(formatMoves(physicalMoves(runBody("do y Rw U Rw'").events))).toBe("Bw U Bw'");
		// A wide turn moves the centers, as a slice does: undone by its face
		// and slice, the cube is solved.
		expect(runBody("do Rw M R' algo goal solved(cube) { }").state.isIdentity()).toBe(true);
	});

	it('takes a wide turn as a generator, and in each', () => {
		const found = runBody("using Rw* { case cube == L' -> () }");
		expect(formatMoves(physicalMoves(found.events))).toBe("Rw'");
		const each = runBody('each Uw { }');
		expect(formatMoves(physicalMoves(each.events))).toBe('Uw Uw Uw Uw');
	});

	it('renames every move through every frame', () => {
		for (const frame of ['x', 'y', 'z', "x y'", 'z2 x']) {
			const f = permutationOf(parseMoves(frame));
			for (const name of ['U', 'R', 'F', 'M', 'E', 'S'] as const) {
				const move: Move = { name, turns: 1 };
				const renamed = renameMove(f, move);
				const expected = applyMoves(applyMoves(SOLVED, parseMoves(frame)), [move]);
				// The state in the turned frame, read back in the first.
				const back = f.compose(expected).compose(f.inverse());
				expect(perm(renamed.name, renamed.turns).equals(back), `${frame} ${name}`).toBe(true);
			}
		}
	});
});

describe('cubie(x): a physical piece', () => {
	it('is found again after the cube is turned', () => {
		// Wherever y* left the cube, turn it back to how it was held.
		for (const turned of ['', 'y', "y'", 'y2']) {
			const result = runBody(
				`let front = cubie(f)\n do ${turned === '' ? '()' : turned}\n using y* { case f is front -> () }\n do R`
			);
			expect(formatMoves(physicalMoves(result.events)), turned).toBe('R');
		}
	});

	it('is told from the piece that looks the same from the new side', () => {
		// On a solved cube every side looks alike: f is /f/ holds however the
		// cube is held, but the front center itself has gone to the left.
		const result = runBody(
			'let front = cubie(f)\n do y\n if f is /f/ { do U }\n if f is front { do D }\n if l is front { do D2 }'
		);
		expect(made(result)).toBe('y U D2');
	});

	it('follows its piece through face turns, with its orientation', () => {
		const result = runBody(
			'let piece = cubie(uf)\n do F\n if rf is piece { do U }\n if fr is piece { do D }\n' +
				' if location(piece) == rf { do U2 }\n if cubie(rf) == piece { do D2 }'
		);
		expect(made(result)).toBe('F U U2 D2');
	});

	it('has a type, prints by where it started, and needs a place', () => {
		expect(
			brief(runBody('do y\n let c: Cubie = cubie(df)\n trace("{c} {location(c)}")').events)
		).toContain('trace cubie(dr) df');
		expect(runError(() => runBody('let c: Moves = cubie(df)')).message).toContain(
			'c should be Moves, not a cubie'
		);
		expect(runError(() => runBody('let c = cubie(R)')).message).toContain(
			'cubie() takes one place: cubie(df)'
		);
	});

	it('is found by its colors: location() of a complete pattern', () => {
		// Where the piece is, spelled so that the pattern matches there.
		expect(brief(runBody('do F\n trace("{location(/uf/)} {location(/fu/)}")').events)).toContain(
			'trace rf fr'
		);
		expect(brief(runBody('do F\n trace("{location(/urf/)}")').events)).toContain('trace rdf');
		// The piece itself, to follow through slice turns (which move the
		// centers, and so the colors' names).
		const result = runBody(
			'do F\n let c = cubie(location(/uf/))\n do E\n trace("{location(c)} {location(/uf/)}")'
		);
		expect(brief(result.events).at(-2)).toBe('trace br ul');
		expect(runError(() => runBody('let w = location(/d_/)')).message).toContain(
			'location() takes a complete pattern, one piece one way round: location(/df/)'
		);
		expect(runError(() => runBody('let w = location(/df/r)')).message).toContain(
			'location() takes a complete pattern'
		);
		expect(runError(() => runBody('let w = location(R)')).message).toContain(
			'location() takes one piece: a complete pattern, location(/df/), or a cubie'
		);
	});
});

describe('trace', () => {
	it('runs in a fun, once per call', () => {
		const defs = 'fun g(): Moves { trace("in g") return R }';
		const result = runBody('do (g())2', SOLVED, defs);
		expect(brief(result.events)).toEqual(['enter main', 'trace in g', 'R', 'R', 'leave']);
	});

	it('prints values into the event stream, in order', () => {
		const result = runBody('do R  trace("after R: {cube}, {{uf}} is {uf}, {solved(uf)}")  do U');
		expect(brief(result.events)).toEqual([
			'enter main',
			'R',
			`trace after R: ${after('R').toString()}, {uf} is uf, true`,
			'U',
			'leave'
		]);
	});
});

describe('errors and limits', () => {
	it('reports evaluation errors with their position', () => {
		const error = runError(() => runBody('do nope'));
		expect(error.message).toBe('2:16: Unknown name: nope');
		expect(runError(() => runBody('do (uf ur ub)')).message).toMatch(/Only moves can be played/);
		expect(runError(() => runBody('let a = R  let a = U')).message).toMatch(/Already defined: a/);
		expect(runError(() => runBody('let cube = R')).message).toMatch(/cube is the cube itself/);
	});

	it('stops a run that makes too many moves or steps', () => {
		const moves = runError(() => runBody('do (R)20', SOLVED, '', { maxMoves: 10 }));
		expect(moves.message).toBe('2:13: Too many moves (more than 10)');
		const steps = runError(() =>
			runBody('each y { each y { each y { } } }', SOLVED, '', { maxSteps: 10 })
		);
		expect(steps.message).toMatch(/Too many steps \(more than 10\)/);
		const deep = runError(() => runFile('algo loop { do loop }\nalgo main { do loop }'));
		expect(deep.message).toMatch(/Algos nested too deep/);
	});

	it('stops repeats too big to make', () => {
		expect(runError(() => runBody('let c = (uf ur ub)  let big = (c)2000')).message).toBe(
			'2:43: Repeat count too large (at most 1000)'
		);
		expect(runError(() => runBody('let a = (R U)1000  let big = (a)1000')).message).toBe(
			'2:42: Too many moves in one value (more than 100000)'
		);
		expect(runError(() => runBody('let a = (R U)1000  let big = (a)50 a')).message).toMatch(
			/Too many moves in one value/
		);
	});

	it('reads a solved cube at the top level, whatever cube is run', () => {
		const source = 'let c = cube\nlet ok = solved(uf)\nalgo main { trace("{c} {ok}") }';
		expect(brief(runFile(source, after('F')).events)).toContain('trace () true');
	});

	it('needs main, and its modules', () => {
		expect(runError(() => runFile('algo other { }')).message).toBe('1:1: No algo main to run');
		expect(runError(() => runFile('import nope\nalgo main { }')).message).toBe(
			'1:1: Unknown module: nope'
		);
		const one = parseRubikon('import two\nlet r1 = R');
		const two = parseRubikon('import one\nlet u1 = U');
		const modules = new Map([
			['one', one],
			['two', two]
		]);
		const error = runError(() =>
			runMain(parseRubikon('import one\nalgo main { }'), SOLVED, undefined, modules)
		);
		expect(error.message).toBe('1:1: Circular import: one');
	});

	it('imports names and runs imported algos', () => {
		const lib = parseRubikon('let sexy = commutator(R, U)\nalgo twice "Twice" { do sexy sexy }');
		const result = runMain(
			parseRubikon("import lib\nfrom lib import sexy as s\nalgo main { do s' lib.twice }"),
			SOLVED,
			undefined,
			new Map([['lib', lib]])
		);
		expect(made(result)).toBe("U R U' R' R U R' U' R U R' U'");
		expect(brief(result.events)).toContain('enter Twice');
	});
});

// --- basic.rbk ---

// basic.rbk's main, its stages by description, and the names they use.
const cfop = evaluateModule(cfopFile);
const basicTop = evaluateModule(basicFile, new Map([['cfop', cfop.exports]]));
const main = basicTop.scope.get('main');
if (main?.kind !== 'algo') {
	throw new Error('basic.rbk has no main');
}
const basicEnv: Env = evaluateLets(main.def.body, basicTop.scope);

function stages(body: readonly Statement[]): Map<string, Algo> {
	const found = new Map<string, Algo>();
	for (const s of body) {
		if (s.kind === 'algo') {
			found.set(s.description ?? '', s);
			for (const [name, inner] of stages(s.body)) {
				found.set(name, inner);
			}
		}
	}
	return found;
}

const STAGES = stages(main.def.body);

function stage(name: string): Algo {
	const found = STAGES.get(name);
	if (found === undefined) {
		throw new Error(`No stage ${name}`);
	}
	return found;
}

function goalHolds(name: string, state: Permutation): boolean {
	const goal = stage(name).goal;
	return goal !== null && evaluateCondition(goal, state, basicEnv);
}

const ORDER = ['First Face', 'Middle', 'Top Cross', 'Top Edges', 'Top Corners', 'Twist Corners'];

function scrambles(seed: number, count: number): Permutation[] {
	const rand = random(seed);
	return Array.from({ length: count }, () => permutationOf(randomMoves(rand, FACES, 30)));
}

// A last layer scramble: the first two layers solved.
function lastLayerScrambles(seed: number, count: number): Permutation[] {
	const rand = random(seed);
	const pieces: Moves[] = ['sune', 'tPerm', 'uPermA'].map((n) => {
		const value = cfop.exports.get(n);
		return value?.kind === 'moves' ? value.moves : [];
	});
	return Array.from({ length: count }, () => {
		let state = SOLVED;
		for (let i = 0; i < 12; i++) {
			state = applyMoves(state, [
				...parseMoves(pick(['U', 'U2', "U'"], rand())),
				...engineMoves(pick(pieces, rand()))
			]);
		}
		return state;
	});
}

describe('basic.rbk, stage by stage', () => {
	it('has the stages of the method', () => {
		expect([...STAGES.keys()]).toEqual([
			'First Face',
			'Bottom Edges',
			'Bottom Corners',
			'Middle',
			'Top Cross',
			'Top Edges',
			'Top Corners',
			'Twist Corners'
		]);
	});

	it('Bottom Edges, then Bottom Corners, from scrambles', () => {
		for (const start of scrambles(1, 30)) {
			const edges = run(stage('Bottom Edges'), start, basicEnv);
			expect(goalHolds('Bottom Edges', edges.state)).toBe(true);
			const corners = run(stage('Bottom Corners'), edges.state, basicEnv);
			expect(goalHolds('Bottom Corners', corners.state)).toBe(true);
			expect(goalHolds('Bottom Edges', corners.state)).toBe(true);
		}
	});

	it('each stage from states where the earlier goals hold', () => {
		for (const start of scrambles(2, 30)) {
			let state = start;
			ORDER.forEach((name, i) => {
				state = run(stage(name), state, basicEnv).state;
				for (const earlier of ORDER.slice(0, i + 1)) {
					expect(goalHolds(earlier, state), `${name}, then ${earlier}`).toBe(true);
				}
			});
		}
	});

	it('the top stages from last layer scrambles', () => {
		for (const start of lastLayerScrambles(3, 50)) {
			expect(goalHolds('Middle', start) && goalHolds('First Face', start)).toBe(true);
			let state = start;
			for (const name of ORDER.slice(2)) {
				state = run(stage(name), state, basicEnv).state;
				expect(goalHolds(name, state), name).toBe(true);
			}
			expect(evaluateCondition(condition('solved(cube)'), state)).toBe(true);
		}
	});
});

// Face turns, as the move history counts them: a half turn is one, whole
// cube turns don't count, and moves that cancel don't count.
function faceTurns(moves: Move[]): number {
	const list = new MoveList();
	list.add(moves);
	return list.history()[0]?.faceTurns ?? 0;
}

describe('basic.rbk, end to end', () => {
	it('solves a solved cube with no moves', () => {
		const result = runMain(basicFile, SOLVED, undefined, MODULES);
		expect(brief(result.events)).toEqual(['bypass The Basic Modern Solution']);
	});

	it('solves random scrambles, like the TypeScript solver', () => {
		const starts = scrambles(1980, 100);
		let rubikon = 0;
		let typescript = 0;
		for (const [i, start] of starts.entries()) {
			const events: RunEvent[] = [];
			const result = runMain(basicFile, start, (e) => events.push(e), MODULES);
			expect(result.events).toEqual(events);
			const shown = physicalMoves(result.events);
			// The moves shown solve the cube (as it's shown, never turned).
			expect(applyMoves(start, shown).toString(), `scramble ${i}`).toBe('()');
			rubikon += faceTurns(shown);
			const list = new MoveList();
			new Beginner(list).solve(start);
			typescript += faceTurns(list.moves);
		}
		console.log(
			`basic.rbk: 100 scrambles, ${rubikon / 100} face turns on average; ` +
				`TypeScript Basic: ${typescript / 100}`
		);
		expect(rubikon).toBeGreaterThan(0);
	});
});
