# Changelog

The simulator and the Rubikon playground share one version, shown beside
each page's title. It follows [semantic versioning](https://semver.org):
the major version changes when something a user relies on changes, the
minor version for new features, and the patch for fixes.

The Rubikon language has a version and a change log of its own, at the
end of [its specification](rubikon.md#14-versions-and-change-log).

## 3.7.2 (2026-12-08)

- The Wikipedia links and the history in METHODS.md, checked against the
  articles themselves: Roux and ZZ link to their own sections of the
  Speedcubing article, and who first paired up the first two layers is
  corrected (René Schoof's idea, published by Treep and Dockhorn in 1981).

## 3.7.1 (2026-12-08)

- Links to Wikipedia for the methods' history and the people behind them:
  on the simulator's page (the layer-by-layer method, David Singmaster,
  CFOP, Jessica Fridrich, Gilles Roux, and Speedcubing, which covers Roux
  and ZZ), and in METHODS.md, with who made each method and when.

## 3.7.0 (2026-12-08)

- The simulator's Solve offers the speedcubing methods too: CFOP, CFOP
  with a four-look last layer, Roux, and ZZ, beside Singmaster and the
  Basic Modern Solution. They are the same Rubikon programs Cube Racing
  races, and each leaves the cube held as it began.

## 3.6.1 (2026-12-08)

- The Rubikon language has a version of its own, now 2.3.0, and a change
  log back to 1.0.0, at the end of its specification (rubikon.md). The
  playground's link to the specification shows the version it runs.

## 3.6.0 (2026-12-08)

- The simulator's Solve now runs Rubikon programs: `singmaster.rbk` and
  `basic.rbk` replace the TypeScript solvers, which are removed. The faces
  turn as before (checked against the 2003 program's recorded solutions,
  the TypeScript solvers' recorded histories, and 500 more scrambles
  each). What looks different: the cube is no longer turned round to
  bring each piece to the front, only turned over and back in Singmaster's
  solution, and the history names the steps as the programs do.
- Cube Racing races programs only. The two TypeScript racers and their
  built-in results are gone (`basic` and `singmaster` are the same
  methods), and a result of theirs saved in a browser is dropped.

## 3.5.0 (2026-12-08)

- David Singmaster's 1981 solution, in Rubikon: `singmaster.rbk` was a
  sketch that didn't run, and now makes the same moves as the simulator's
  Singmaster solver, stage by stage (checked on 500 scrambles). It is in
  the playground's library, added to one saved earlier, and in Cube
  Racing: 129.7 turns on average, beside 126.9 for `basic`.
- Rubikon: `location(/uf/)` finds a piece by its colors (a complete
  pattern), so a program can keep hold of it, `cubie(location(/uf/))`,
  through turns of a middle slice, which carry the centers round and so
  rename the colors.
- LANGUAGE.md: what Singmaster asked of the language (proposals 19 and
  20, not built): patterns under a search that turns a slice, and a
  search in a set order.

## 3.4.0 (2026-12-07)

- ZZ, the third most used speedcubing method, written in Rubikon to race:
  orient every edge, solve the cross, pair up the first two layers with
  turns of the top, right, and left only, then the top corners (COLL, 42
  cases) and the top edges. Cube Racing comes with its result: 63.5 turns
  on average, against 65.3 for Roux and 66.8 for cfopFull. As with Roux,
  that compares these programs, not the methods in cubers' hands
  (METHODS.md says why).
- Its steps are modules, each starting with a summary: `eocross`, `zzf2l`,
  and `coll`. The playground adds them and `zz` to a library saved
  earlier.
- LANGUAGE.md: what ZZ asked of the language (proposals 14 to 18, not
  built): a `fun` that returns a condition, counting, a table of cases in
  a mirror, and faster wide searches.

## 3.3.0 (2026-12-07)

- Roux, the second most used speedcubing method, written in Rubikon to
  race: two blocks, the four top corners at once (CMLL, 42 cases), then
  the last six edges turning only the middle slice and the top. Cube
  Racing comes with its result: 65.3 turns on average, against 66.8 for
  cfopFull. The two come out about even here because the program builds
  Roux's blocks by CFOP's rules; in cubers' hands Roux takes fewer turns
  (METHODS.md says why).
- Its steps are modules, each starting with a summary: `cmll` and `lse`.
  The playground adds them and `roux` to a library saved earlier, and
  replaces the `f2l` example saved by 3.2, if you hadn't changed it, with
  the current one (which `roux` needs).
- Rubikon: `cubie(x)` now works. It is the physical piece at a place, and
  follows that piece through every turn, so a method can find again the
  side of the cube it held in front: `let front = cubie(f)`, then
  `using y* { case f is front -> () }`.
- LANGUAGE.md: what Roux asked of the language (proposals 9 to 13, not
  built), chiefly a way to state a goal that later steps undo for a while.

## 3.2.0 (2026-12-07)

- CFOP, the method most speedcubers use, written in Rubikon, in two forms
  to race: `cfopFull` (cross, 41 F2L pairs, 57 OLLs, 21 PLLs) and
  `cfop4look` (the same first two layers, then the two-look last layer
  beginners learn: 16 sequences instead of 78). Cube Racing comes with
  their results: 66.8 and 74.2 turns on average, against 126.9 for
  basic.rbk.
- The steps are modules other programs can import: `f2l`, `oll`, and
  `pll`, each starting with a summary of what the step does and how its
  cases are recognized.
- The playground adds these five examples to a library saved earlier too
  (once, and never over a program of yours with the same name).
- Rubikon: wide turns (`Rw`, `Fw2`, …) now work. Each is one move, the
  face and the slice next to it, and the 3D cube turns both layers
  together.
- Rubikon: `==` compares permutations relative to the centers, so a
  sequence with slice or wide turns in it equals the same thing done with
  face turns (`M == L' R`), and `cube == tPerm'` asks whether `tPerm`
  solves the cube.
- METHODS.md: which speedcubing methods are used and how widely, each
  method here step by step, and where the sequences come from. LANGUAGE.md
  lists what writing them asked of the language (proposals, not built).

## 3.1.1 (2026-11-08)

- Page views are counted with the shared mckoss.com Umami analytics loader.

## 3.1.0 (2026-10-14)

- Programs saved in the playground before 3.0 run again. The basic example,
  if you hadn't changed it, is replaced by the current one; any other
  program has `search` renamed to `using` (which keeps its moves). Before,
  the playground opened the old basic and it failed with a syntax error.
- Writing `search` now says it is `using`.

## 3.0.0 (2026-10-13)

- Rubikon: `search` is now `using`, and makes the turns it finds before
  the case's action, so `search U* as t { case … -> do t F2 }` is now
  `using U* { case … -> do F2 }`. Write `as t` to place the turns yourself,
  as in a conjugate (`do t<F>`); then nothing is made implicitly. A
  program that still says `search` won't parse: rename it, and drop
  `as t` and the leading `t` where the turns come first.
- The keyword poem in rubikon.md, rewritten for `using`.

## 2.1.0 (2026-09-29)

- Cube Racing, at the bottom of the playground: race a program's
  `algo main`, or one of the TypeScript solvers, on 500 random scrambles
  made from a seed, and see the best, worst, average, and median number of
  moves (counted as the move history counts them), a histogram, and any
  cube it couldn't solve, with why; Load cube puts that cube on the page to
  run it again. Races run in the background with a Cancel button, your
  results are kept in the browser, and the site comes with results for
  basic.rbk and both TypeScript solvers (`npm run build:benchmarks`; a test
  checks they're current).

## 2.0.0 (2026-09-29)

The simulator rebuilt as a Svelte site, with the 2003 simulator's
controls, permutation engine, and solver brought back.

- Face, slice, and whole cube turns with buttons or the keyboard; Scramble;
  Solve with the Singmaster solver or the Basic Modern Solution, played
  through or stepped move by move and algo by algo (Next algo).
- The move history, grouped by algo and in step with the cube: moves not
  yet played are dimmed, and the current move and its algos are marked.
- The current permutation in cycle notation, and a catalog of sequences
  with their effects.
- The Rubikon playground: write Rubikon, run any algo or named sequence on
  the cube, keep a library of programs in the browser, and see `trace`
  lines in the history.
- A favicon of the site's own cube.

## 1.0.0 (April 2003)

The first simulator, in the WildTangent 3D browser plugin (long gone). Its
3D view was redone with Three.js in 2023.
