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
				/** Absolute /ai/_app/… URLs (works when the page URL is /ai or /ai/). */
				relative: false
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