// The solvers the simulator offers, by name, for the page to list.
// solvers.ts runs them: the page loads it when Solve is first used, since
// it brings the Rubikon parser with it (which only runs in the browser).

export const SOLVER_NAMES = [
	'Singmaster',
	'Basic Modern Solution',
	'CFOP (four-look last layer)',
	'CFOP',
	'Roux',
	'ZZ'
] as const;

export type SolverName = (typeof SOLVER_NAMES)[number];
