# Speedcubing Methods in Rubikon

The methods speedcubers use, written as Rubikon programs that
[Cube Racing](https://mckoss.com/cubing/playground) can race against each
other and against the Basic Modern Solution: CFOP, Roux, and ZZ so far. This file has the research
behind them (which methods, how widely used, what their steps are, and
where their sequences come from) and a summary of each method as it is
written here.

## What is here

| Program                                    | Method                       | Sequences to learn         | Turns, on average |
| ------------------------------------------ | ---------------------------- | -------------------------- | ----------------- |
| [`zz.rbk`](rubikon/zz.rbk)                 | ZZ                           | 20 + 42 + 4                | 63.5              |
| [`roux.rbk`](rubikon/roux.rbk)             | Roux                         | 42, and the last six edges | 65.3              |
| [`cfopFull.rbk`](rubikon/cfopFull.rbk)     | CFOP                         | 41 + 57 + 21               | 66.8              |
| [`cfop4look.rbk`](rubikon/cfop4look.rbk)   | CFOP, four-look last layer   | 41 + 10 + 6                | 74.2              |
| [`basic.rbk`](rubikon/basic.rbk)           | Basic Modern Solution        | 7                          | 126.9             |
| [`singmaster.rbk`](rubikon/singmaster.rbk) | Singmaster's solution (1981) | 12                         | 129.7             |

Each can be watched solving a cube: choose it beside Solve on the
[simulator](https://mckoss.com/cubing/), or open it in the playground.

The turns are from the built-in race: 500 random scrambles (seed 1), a
half turn, a slice turn, and a wide turn each counting as one, and turns of
the whole cube as none. **Read them as a comparison of these programs, not
of the methods in a cuber's hands:** see
[How these differ from a person's solve](#how-these-differ-from-a-persons-solve).

The programs are made of modules, one per part of a method, which other
methods can use too:

| Module                               | Steps (algos)                                   | Sequences                                    |
| ------------------------------------ | ----------------------------------------------- | -------------------------------------------- |
| [`f2l.rbk`](rubikon/f2l.rbk)         | `cross`, `pairs`; `edgeHome()` (one edge)       | `pair1` to `pair41`                          |
| [`oll.rbk`](rubikon/oll.rbk)         | `orient`; `orient2` (two looks); `corners`      | `oll1` to `oll57`                            |
| [`pll.rbk`](rubikon/pll.rbk)         | `permute`; `permute2` (two looks)               | `tPerm`, `uPermA`, … (21)                    |
| [`cmll.rbk`](rubikon/cmll.rbk)       | `corners`                                       | `sLeftBar`, `hColumns`, … (42)               |
| [`lse.rbk`](rubikon/lse.rbk)         | `orient`, `sides`, `middle`                     | in the cases (31, 29, and 11)                |
| [`eocross.rbk`](rubikon/eocross.rbk) | `orient`, `cross`; `needs(e)` (is an edge bad?) | in the rules                                 |
| [`zzf2l.rbk`](rubikon/zzf2l.rbk)     | `pairs`                                         | `pair1` to `pair20`                          |
| [`coll.rbk`](rubikon/coll.rbk)       | `corners`                                       | `sLeftBar`, `hColumns`, … (42, CMLL's names) |

The last two rows are the simulator's own methods, there to compare
against: neither is a speedcubing method. `singmaster.rbk` is David
Singmaster's solution from _Notes on Rubik's Magic Cube_ (1981), as the
2003 simulator ran it. Both are what the simulator's Solve button runs,
and both are checked against recordings of the solvers they were written
from, the 2003 program's own solutions among them (`conformance.spec.ts`:
the same moves, stage by stage).

Next: Petrus, if rules that plan nothing ahead can build its blocks.

## Who made them, and where to read their history

Wikipedia has an article on CFOP and on the layer-by-layer method. Roux
and ZZ have none of their own: its "Roux method" and "ZZ method" pages lead
to those sections of its Speedcubing article, and it has a biography of
Gilles Roux but none of Zbigniew Zborowski. This is from the articles as
they read on 8 December 2026.

| Method                                | Who, and when                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Wikipedia                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Singmaster's solution                 | David Singmaster, in _Notes on Rubik's "Magic Cube"_: self-published in October 1979, enlarged in a fifth edition in August 1980, and republished in 1981 by Penguin, with a US edition by Enslow (which the simulator's solution was taken from).                                                                                                                                                                                                            | [David Singmaster](https://en.wikipedia.org/wiki/David_Singmaster)                                                           |
| Basic Modern Solution, layer by layer | The approach Singmaster's book pioneered, as beginners learn it now.                                                                                                                                                                                                                                                                                                                                                                                          | [Layer-by-layer method](https://en.wikipedia.org/wiki/Layer-by-layer_method)                                                 |
| CFOP                                  | Several cubers in the early 1980s. Solving the first two layers in pairs was René Schoof's idea, first published in the Netherlands in 1981 by Anneke Treep and a co-author named Dockhorn, along with a last layer in two steps. Jessica Fridrich took up the pairs in 1982, from Guus Razoux Schultz, and worked out the last layer's two steps (OLL, PLL) herself. She published the method on the web in 1997, and it is also called the Fridrich method. | [CFOP method](https://en.wikipedia.org/wiki/CFOP_method), [Jessica Fridrich](https://en.wikipedia.org/wiki/Jessica_Fridrich) |
| Roux                                  | Gilles Roux, a French speedcuber, over some years (the articles give no date).                                                                                                                                                                                                                                                                                                                                                                                | [Roux method](https://en.wikipedia.org/wiki/Roux_method), [Gilles Roux](https://en.wikipedia.org/wiki/Gilles_Roux)           |
| ZZ                                    | Zbigniew Zborowski, who proposed it in 2006; the method is named for him.                                                                                                                                                                                                                                                                                                                                                                                     | [ZZ method](https://en.wikipedia.org/wiki/ZZ_method)                                                                         |

The articles don't agree on everything. The Speedcubing article credits
the first two layers in pairs to Guus Razoux Schultz, where the CFOP
article says he used the idea and didn't invent it. The CFOP article gives
Dockhorn's first name as Kurt in one place and Hans in another. And
Singmaster's solution is dated 1980 where the book's fifth edition is
meant, 1981 where the Penguin and Enslow editions are.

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

The first five, COLL, and CMLL are in this repository. A set of hundreds (ZBLL,
ZBLS) would be a table of sequences with nothing new to say about the
method; see "A case named by its sequence" in [LANGUAGE.md](LANGUAGE.md)
for what would make one cheap to write.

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

### Roux ([`roux.rbk`](rubikon/roux.rbk))

No cross, and (for a person) no turning the cube round: two blocks, then
everything else with the top layer and the middle slice.

1. **Blocks** (about 38 turns here). Two 1×2×3 blocks, one on the left
   side of the cube and one on the right: the first two layers, less the
   middle slice between them. Here: the bottom edge of each block (5
   turns), then the four corner and edge pairs, as CFOP solves them (33).
2. **CMLL, the top corners** (about 10 turns). All four at once, without a
   care for the edges. There are 42 cases, in eight groups by the way the
   corners are twisted (O, H, Pi, U, T, S, As, L); the cases of a group are
   told apart by the colors on the corners' sides.
3. **LSE, the last six edges** (about 16 turns), turning only the middle
   slice (M) and the top (U):
   - _Orient_ (6.5): an edge is good when its top or bottom color faces up
     or down. Bad edges come in twos; a few turns make all six good.
   - _Sides_ (5.5): put the top left and top right edges in place.
   - _Middle_ (4.4): the last four edges can be only 12 ways; each is at
     most 7 turns from solved.

### ZZ ([`zz.rbk`](rubikon/zz.rbk))

Orient every edge first; after that no step needs a turn of the front or
back face, and the last layer's edges are sure to face up.

1. **EO, edge orientation** (about 7 turns). An edge is good when it can
   go home without a quarter turn of the front or back, and bad when it
   can't. Only those quarter turns change it: each flips the four edges on
   its face. So bring bad edges to the front, four at a time, and turn it.
   The file says how to tell a bad edge by looking at it.
2. **Cross** (about 8 turns). The four bottom edges, with half turns of
   the front and back only, so every edge stays good.
3. **F2L** (about 31 turns). The four corner and edge pairs, as in CFOP,
   but with turns of R and U (for a slot on the right) or L and U (on the
   left) only. An edge is never the wrong way round, so a pair has 20
   cases, not 41.
4. **COLL, the top corners** (about 11 turns). The top edges already face
   up. All four corners at once, keeping them so: the same 42 cases as
   Roux's CMLL, with sequences that leave the edges facing up.
5. **The top edges** (about 7 turns). Four cases, from
   [`pll.rbk`](rubikon/pll.rbk): a cycle of three either way, or two
   swaps.

### How these differ from a person's solve

The programs follow fixed rules and plan nothing ahead.

**CFOP.** A speedcuber plans the whole cross (and often the first pair)
while inspecting the cube, so the cross takes 6 or 7 turns instead of 10;
looks ahead to choose the next pair, and knows the cases from other
angles, to avoid turning the cube; and averages 55 to 60 turns for the
whole solve, where `cfopFull.rbk` takes 67.

**Roux.** The gap is wider, and it is nearly all in the blocks. A Roux
solver builds each block freely, the first planned whole during
inspection, and averages about 48 turns for the solve (the Speedsolving
wiki's figure); block building is planning, not rules, so `roux.rbk`
builds its blocks with CFOP's pairs and takes 65. Two smaller
differences:

- The corner sequences here keep the whole first two layers, so that a
  case can be done from whichever side shows it. Many CMLLs a Roux solver
  uses are shorter because they are allowed to scramble the middle slice.
- A Roux solver lets the centers and the top layer ride out of line
  through the last six edges and puts them right at the very end. Here
  every step has to end with both in line (the step's goal, and every
  goal before it, is checked there, and colors are named by the centers),
  which costs a turn or two a step; and a case can't be found by turning
  the top first, so each is listed as it is: 31 ways the bad edges can
  lie, where a person learns 9 shapes.

**ZZ.** A ZZ solver counts the bad edges while inspecting the cube and
plans the whole first step, orienting the edges and placing bottom edges
with the same turns: either all four (EOCross) or only the front and back
ones (EOLine, which can always be done in 9 turns, 6 on average), leaving
the other two for the blocks. The Speedsolving wiki gives 45 turns for a
whole solve with EOLine and 53 with EOCross (search summaries again; see
the caution above); `zz.rbk` takes 63. Here the
edges are oriented by rule, one bad edge at a time to the front (7 turns,
where the fewest possible average under 5), and only then is the cross
solved (8 more). Three smaller differences:

- Rubikon has no numbers, so the rules can't count the bad edges. With 2,
  6, or 10 of them a person turns the front once with one or three bad
  edges on it, and is left with fours; these rules take fours first and
  meet the odd pair at the end, which costs a turn or two.
- A ZZ solver never turns the cube. `zzf2l.rbk` looks from the front and
  from the back, since each case is written for the two front slots.
- For the last layer many ZZ solvers learn ZBLL (493 cases, one look).
  COLL and then the top edges takes two looks.

So the race says less about these three methods than the table's top
rows suggest: with these rules they come out within four turns of each
other, and in cubers' hands Roux and ZZ take fewer turns than CFOP. The order of the methods in a
race, and the share of turns each step takes, are what to read from the
numbers; a method's speed in the hand also depends on how fast its turns
are to make and how long its cases take to recognize, which nothing here
measures.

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
- **CMLL:** the case names, groups, and 34 of the sequences are from Kian
  Mansour's CMLL list and the list in the `onionhoney/roux-trainers`
  repository. For each case the shortest known sequence that keeps the
  whole first two layers was taken (see Roux, above); for 7 cases that is
  a COLL (the same corners, solved without flipping the top edges) from
  the lists copied in `moishy-r/moishy-cubing` and the "Best COLL
  algorithms" sheet, and for one it is an A perm.
- **COLL:** for each of CMLL's 42 cases, the shortest known sequence that
  keeps the first two layers and leaves the top edges facing up: 27 from
  the COLL lists (as copied in `moishy-r/moishy-cubing`, and the "Best
  COLL algorithms" sheet), 14 from the CMLL lists above, and one from the
  two-look sets.
- **ZZ's first two layers and first step:** not from a list. Each pair
  sequence is the shortest in R and U for its case, found by search (3 to
  9 turns); the left ones are written as its mirror image
  (`reflect(pair7, M)`). The tables in `eocross.rbk` (which turns bring a
  bad edge to the front, and which take a bottom edge home) are also the
  shortest, found by search among turns that flip no edge.
- **LSE:** not from a list. For each case, the shortest sequence in M and
  U that leaves the centers and the top corners in line, found by search
  (the published sequences don't, which Roux doesn't need them to).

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
- each of the 42 CMLLs keeps the first two layers and turns up as many
  corners as its group says, and together, with turns of the top before
  and after, they cover all 648 ways the top corners can be;
- each of the 42 COLLs does the same and leaves the top edges facing up;
- `eocross.orient` makes every edge good from each of the 2,048 patterns
  of bad edges, in at most 15 turns, and `eocross.cross` then solves the
  bottom edges without a quarter turn of the front or back;
- each of ZZ's 20 pair sequences turns only R and U, solves the front
  right pair and leaves the cross and the other pairs alone; together they
  cover all 74 places a pair with a good edge can be; and on random
  scrambles the pairs step turns only R, U, and L and leaves the top edges
  facing up;
- the three LSE steps, one after another, solve every one of the 11,520
  ways the last six edges can be, turning only M and U, in at most 11, 7,
  and 7 turns;
- each step's algo solves every one of its cases however the top is
  turned, and the methods solve random scrambles.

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
- https://en.wikipedia.org/wiki/Layer-by-layer_method,
  https://en.wikipedia.org/wiki/David_Singmaster,
  https://en.wikipedia.org/wiki/Jessica_Fridrich, and
  https://en.wikipedia.org/wiki/Gilles_Roux (who made each method; these
  and the two above were read, not only searched for)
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
- https://sites.google.com/view/kianroux/cmll (Kian Mansour's CMLLs) and
  https://github.com/onionhoney/roux-trainers
- https://github.com/moishy-r/moishy-cubing (a copy of
  https://speedcubedb.com/a/3x3/COLL) and the "Best COLL algorithms"
  sheet linked from https://sites.google.com/view/zzmethod
- Where cubers look them up: https://jperm.net, https://www.cubeskills.com,
  https://speedcubedb.com
