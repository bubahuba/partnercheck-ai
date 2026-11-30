import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { llmDevProxyPlugin } from './vite/llmDevProxy.js';

/** Deploy target: https://partnercheck.huba.sk/ai */
const APP_BASE = '/ai';

export default defineConfig({
	plugins: [
		llmDevProxyPlugin(),
		sveltekit({
			adapter: adapter({
				fallback: 'index.html',
				strict: false
			}),
			paths: {
				base: APP_BASE,
				/** Relative asset URLs survive subfolder deploy; pair with trailing slash or nginx redirect. */
				relative: true
			},
			prerender: {
				entries: ['*']
			},
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			}
		})
	]
});