import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { readFileSync } from 'node:fs';

// The site's version (package.json), shown in the page headings.
const { version } = JSON.parse(
	readFileSync(new URL('./package.json', import.meta.url), 'utf8')
) as {
	version: string;
};

export default defineConfig({
	define: { __APP_VERSION__: JSON.stringify(version) },
	plugins: [
		// Resize and convert images imported with <enhanced:img> at build time.
		enhancedImages(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// Served from mckoss.com/cubing (GitHub Pages for this repository).
			paths: { base: process.argv.includes('dev') ? '' : '/cubing' }
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					// Some tests solve hundreds of cubes, and take several
					// seconds when the files run side by side.
					testTimeout: 30_000,
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
