# Speedcubing Methods in Rubikon

The methods speedcubers use, written as Rubikon programs that
[Cube Racing](https://mckoss.com/cubing/playground) can race against each
other and against the Basic Modern Solution. This file has the research
behind them (which methods, how widely used, what their steps are, and
where their sequences come from) and a summary of each method as it is
written here.

## What is here

| Program                                  | Method                     | Sequences to learn | Turns, on average |
| ---------------------------------------- | -------------------------- | ------------------ | ----------------- |
| [`cfopFull.rbk`](rubikon/cfopFull.rbk)   | CFOP                       | 41 + 57 + 21       | 66.8              |
| [`cfop4look.rbk`](rubikon/cfop4look.rbk) | CFOP, four-look last layer | 41 + 10 + 6        | 74.2              |
| [`basic.rbk`](rubikon/basic.rbk)         | Basic Modern Solution      | 7                  | 126.9             |

The turns are from the built-in race: 500 random scrambles (seed 1), a
half turn, a slice turn, and a wide turn each counting as one, and turns of
the whole cube as none.

The CFOP programs are made of three modules, one per part of the method,
which other methods can use too:

| Module                       | Steps (algos)                              | Sequences                 |
| ---------------------------- | ------------------------------------------ | ------------------------- |
| [`f2l.rbk`](rubikon/f2l.rbk) | `cross`, `pairs`                           | `pair1` to `pair41`       |
| [`oll.rbk`](rubikon/oll.rbk) | `orient`; `orient2` (two looks); `corners` | `oll1` to `oll57`         |
| [`pll.rbk`](rubikon/pll.rbk) | `permute`; `permute2` (two looks)          | `tPerm`, `uPermA`, … (21) |

Next: Roux and ZZ; then Petrus, if rules that plan nothing ahead can build
its blocks.

## Which methods, and how widely used

**These figures are approximate.** They come from the summaries a web
search gave of the pages cited under [Sources](#sources), in December 2026;
the pages themselves could not be opened from where this was written, so
none of the numbers was read in its context.

- **CFOP** (cross, F2L, OLL, PLL; also called the Fridrich method) is what
  most speedcubers use: 81% to 84% of those answering the r/Cubers
  "megasurveys" (about 1,400 people each), and all but a few of the fastest
  hundred.
- **Roux** (two 1×2×3 blocks, the last four corners, the last six edges) is
  second, at about 6% in the same surveys; 6 of the top 100 by average and
  2 of the 16 finalists at the 2025 world championship use it. It is
  stronger one-handed.
- **ZZ** (edge orientation first, then the first two layers with only R, U,
  and L turns) is about 2%.
- **Petrus** (a 2×2×2 block, grown to 2×2×3, then edge orientation) and
  everything else are under 1% each.
- **At the top, the change since 2024 is ZB:** CFOP with the last pair and
  the last layer done by larger sets (ZBLS, 302 cases; ZBLL, 493 cases), so
  the last layer takes one look. The single record (2.51 seconds, Xuanyi
  Geng, October 2026) was a ZB solve. How much of it is a new method and
  how much is CFOP with more sequences is argued about.

What cubers learn, in the usual order:

| Set          | Cases | For                                                           |
| ------------ | ----- | ------------------------------------------------------------- |
| Two-look OLL | 10    | The top face, in two steps (3 for the edges, 7 for corners)   |
| Two-look PLL | 6     | The top layer's places, in two steps (2 corners, 4 edges)     |
| F2L          | 41    | A corner and its edge together; often worked out, not learned |
| PLL          | 21    | The top layer's places, in one look                           |
| OLL          | 57    | The top face, in one look                                     |
| COLL         | 42    | Corners of the last layer when its edges are already oriented |
| CMLL         | 42    | Roux's last four corners                                      |
| ZBLL         | 493   | The whole last layer in one look, edges already oriented      |

The first five are in this repository. A set of hundreds (ZBLL, ZBLS) would
be a table of sequences with nothing new to say about the method; see
"A case named by its sequence" in [LANGUAGE.md](LANGUAGE.md) for what
would make one cheap to write.

## The methods, step by step

### CFOP ([`cfopFull.rbk`](rubikon/cfopFull.rbk))

Hold the cube with the bottom color down throughout.

1. **Cross** (about 10 turns here). Solve the four bottom edges, each
   lined up with the center beside it. Take each edge the shortest way
   home that leaves the bottom edges already solved alone: a single turn
   if it is beside its place, down from the top if it is there, and round
   by the top if it is in the wrong bottom place.
2. **F2L, the first two layers** (about 33 turns). Each bottom corner
   belongs with the middle layer edge above it: a pair. With both pieces
   in the top layer or in their own slot there are 41 cases, each with a
   short sequence that puts the pair away at the front right. Turn the
   cube until some pair shows a case there, turn the top to line it up,
   and do the sequence; four times. A pair with a piece stuck in another
   slot is lifted out to the top first.
3. **OLL, orient the last layer** (about 10 turns). Make the top face one
   color. The top layer can be turned 57 ways, grouped by the shape the
   top color makes (a dot, a line, an L, a cross, a fish, …). Recognize
   the case from the top face and from which way the corners face, and do
   its sequence.
4. **PLL, permute the last layer** (about 14 turns). The top pieces are
   the right way up; put them in their places. There are 21 cases, named
   after letters (T, U, A, …). Recognize the case from the colors round
   the sides of the top layer and do its sequence; turn the top to finish.

### CFOP with a four-look last layer ([`cfop4look.rbk`](rubikon/cfop4look.rbk))

What most people learn first after a beginner's method: the same cross and
pairs, and a last layer that needs 16 sequences instead of 78.

1. **Cross**, and 2. **F2L**, as above.
2. **OLL in two looks** (about 15 turns).
   - _Top cross:_ the top edges show a line, an L, or just the center.
     One of three sequences (all built from `F<sexy>`) makes the cross.
   - _Top corners:_ seven ways the corners can then be turned (Sune,
     Antisune, and five more); one sequence each.
3. **PLL in two looks** (about 17 turns).
   - _Top corners:_ if two corners side by side show the same color on
     the side they share ("headlights"), a cycle of three corners (an A
     perm) puts all four right; with no headlights, two corners swap
     across the diagonal (the Y perm).
   - _Top edges:_ a cycle of three (a U perm, either way), or two swaps
     (H: across; Z: side by side).

### How these differ from a person's solve

The programs follow fixed rules and plan nothing ahead. A speedcuber plans
the whole cross (and often the first pair) while inspecting the cube, so
the cross takes 6 or 7 turns instead of 10; looks ahead to choose the
next pair, and knows the cases from other angles, to avoid turning the
cube; and averages 55 to 60 turns for the whole solve, where `cfopFull.rbk`
takes 67. The order of the methods in a race, and the share of turns each
step takes, are what to read from the numbers; a method's speed in the
hand also depends on how fast its turns are to make and how long its cases
take to recognize, which nothing here measures.

## Where the sequences come from, and how they are checked

There is no one official list of any of these sets: each case has several
known sequences, and lists differ in which they give. The ones here are
from lists speedcubers learn from, as copied in public repositories (the
lists' own pages could not be opened):

- **F2L and PLL:** the algorithm lists of cubingapp.com, from its
  repository (`spencerchubb/cubingapp`, `F2L.json` and `PLL.json`).
- **OLL:** the CubeSkills OLL sheet (Feliks Zemdegs and Andy Klise), as
  copied with the standard case numbers and nicknames in
  `Roman-/oll_trainer` (`algsinfo.js`). The numbers are standard; the
  nicknames are that sheet's.
- **Two-look sets:** the same sequences (the two-look cases are OLL 2,
  44, 45, and 21 to 27; and the A, Y, U, H, and Z perms).

Changes made in writing them down:

- Notation: lower case wide turns (`r`) are `Rw`; decorative parentheses
  are dropped.
- Structure: each sequence is written to show how it works, as
  conjugates (`F<sexy>` is `F`, then `sexy`, then `F'`), repeats, and the
  two triggers cubers name (`sexy` is `R U R' U'`; `sledgehammer` is
  `R' F R F'`). The turns are the same turns.
- A sequence published with a turn of the whole cube in it, and none to
  undo it, gets the turn back at its end, so nothing after it is affected
  (eight OLLs).
- OLL 36 is published as `… l U' R' U x`; here its last turns are
  `R B' R' B`, which is the same thing done without turning the cube over.

Every sequence is checked on the cube engine
([`methods.spec.ts`](src/lib/rubikon/methods.spec.ts)):

- each of the 57 OLLs turns the top face up and leaves the first two
  layers alone, and together they cover all 215 ways the last layer can be
  misoriented;
- each of the 21 PLLs moves only the top layer's pieces and keeps them
  the right way up, the permutation written under it is the one it makes,
  and together they cover all 288 arrangements;
- each of the 41 F2L sequences solves the front right pair and leaves the
  cross and the other three pairs alone, and together they cover all 149
  places the pair can be;
- each step's algo solves every one of its cases however the top is
  turned, and the two methods solve random scrambles.

## Sources

Method popularity and records (search summaries only; see the caution
above):

- https://www.scheopner.com/cube/ (megasurvey shares; Roux in the top 100)
- https://basilio.dev/cubing/megasurvey6/ (megasurvey 6, 2023)
- https://www.speedsolving.com/threads/what-is-your-main-3x3-method.98169/
- https://rouxcubing.com/
- https://speedcubing.org/blogs/news/what-is-the-most-common-speedcubing-method
- https://en.wikipedia.org/wiki/Speedcubing and
  https://en.wikipedia.org/wiki/CFOP_method
- https://www.speedsolving.com/wiki/index.php/ZB_Method
- https://ruwix.com/blog/rubiks-cube-world-record-2_51-xuanyi-geng/

Methods, steps, and case counts:

- https://www.speedsolving.com/wiki/index.php/3x3x3_speedsolving_methods
- https://www.speedsolving.com/wiki/index.php/CFOP_method
- https://www.speedsolving.com/wiki/index.php/Roux_method
- https://www.speedsolving.com/wiki/index.php/ZZ-a and
  https://www.speedsolving.com/wiki/index.php/ZZ_F2L
- https://www.speedsolving.com/wiki/index.php/Petrus_Method

Sequences:

- https://github.com/spencerchubb/cubingapp (the data behind
  https://cubingapp.com/algorithms/)
- https://github.com/Roman-/oll_trainer (a copy of
  https://www.cubeskills.com/uploads/pdf/tutorials/oll-algorithms.pdf)
- Where cubers look them up: https://jperm.net, https://www.cubeskills.com,
  https://speedcubedb.com
