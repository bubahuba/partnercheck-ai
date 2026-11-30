<script lang="ts">
	import '../app.css';
	import { afterNavigate } from '$app/navigation';
	import { trackPageView } from '#lib/analytics';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => trackPageView());
	afterNavigate(() => trackPageView());
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={`${import.meta.env.BASE_URL}appicon.png`} />
	<link rel="apple-touch-icon" href={`${import.meta.env.BASE_URL}appicon.png`} />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>PartnerCheck — color souls</title>
</svelte:head>

{@render children()}