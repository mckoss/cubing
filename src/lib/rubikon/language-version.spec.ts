// The language's version (language-version.ts) is the one rubikon.md
// states, and the newest entry in its change log (§14).

import { describe, expect, it } from 'vitest';
import spec from '../../../rubikon.md?raw';
import { RUBIKON_VERSION } from './language-version';

// The change log's entries, newest first: "### 2.3.0 (2026-12-08; site 3.5.0)".
function entries(): { version: string; date: string; site: string }[] {
	const log = spec.slice(spec.indexOf('## 14. Versions and change log'));
	return [
		...log.matchAll(/^### (\d+\.\d+\.\d+) \((\d{4}-\d{2}-\d{2}); site (\d+\.\d+\.\d+)\)$/gm)
	].map(([, version = '', date = '', site = '']) => ({ version, date, site }));
}

// A version as a number that sorts: 2.3.0 is 2003000.
function rank(version: string): number {
	const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
	return major * 1_000_000 + minor * 1000 + patch;
}

describe("the language's version", () => {
	it('is the one rubikon.md states at its top', () => {
		expect(RUBIKON_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
		const stated = /^\*\*Version (\d+\.\d+\.\d+)\*\*/m.exec(spec)?.[1];
		expect(stated).toBe(RUBIKON_VERSION);
		expect(spec.indexOf('**Version ')).toBeLessThan(spec.indexOf('## 1. Introduction'));
	});

	it("is the change log's newest entry, and the entries go back in order to 1.0.0", () => {
		const log = entries();
		expect(log[0]?.version).toBe(RUBIKON_VERSION);
		expect(log.at(-1)?.version).toBe('1.0.0');
		// Every "###" heading in the section is an entry.
		const section = spec.slice(spec.indexOf('## 14. Versions and change log'));
		expect(log.length).toBe(section.match(/^### /gm)?.length);
		for (let i = 1; i < log.length; i++) {
			const [newer, older] = [log[i - 1], log[i]];
			if (newer === undefined || older === undefined) throw new Error('no entry');
			expect(rank(newer.version), newer.version).toBeGreaterThan(rank(older.version));
			expect(newer.date >= older.date, newer.version).toBe(true);
			expect(rank(newer.site), newer.version).toBeGreaterThan(rank(older.site));
		}
	});
});
