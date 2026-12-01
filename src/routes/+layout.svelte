<script lang="ts">
	import '../app.css';
	import { afterNavigate } from '$app/navigation';
	import { trackPageView } from '#lib/analytics';
	import PwaInstallBanner from '#lib/components/PwaInstallBanner.svelte';
	import { registerServiceWorker } from '#lib/pwa/registerServiceWorker';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const base = import.meta.env.BASE_URL;

	onMount(() => {
		trackPageView();
		registerServiceWorker();
	});
	afterNavigate(() => trackPageView());
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={`${base}appicon.png`} />
	<link rel="apple-touch-icon" href={`${base}icons/apple-touch-icon.png`} />
	<link rel="manifest" href={`${base}manifest.webmanifest`} />
	<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
	<meta name="theme-color" content="#0a0a0c" />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
	<meta name="description" content="Compare contact compatibility via phone-number colors and AI readings." />
	<title>PartnerCheck — color souls</title>
</svelte:head>

{@render children()}
<PwaInstallBanner />