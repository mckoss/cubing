// The version of the Rubikon language: of what rubikon.md specifies and
// the runtime here runs.  It is apart from the site's version
// (package.json), and changes only when the language does.
//
// rubikon.md §14 has the rules for raising it and the change log; every
// change to the language adds an entry there and raises this
// (language-version.spec.ts keeps the two in step).
export const RUBIKON_VERSION = '2.3.0';
