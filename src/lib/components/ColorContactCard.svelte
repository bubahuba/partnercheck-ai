<script lang="ts">
	import { profileFromColorValue, type PersonColorProfile } from '#lib/color/phoneColor';

	interface Props {
		color: number;
		displayName: string;
		entryKey: string;
		showName?: boolean;
		innerRatio?: number;
	}

	let { color, displayName, entryKey, showName = false, innerRatio = 0.2 }: Props = $props();

	const profile: PersonColorProfile = $derived(profileFromColorValue(color));
	const outerFlex = $derived(1 - innerRatio);
</script>

<article class="color-card" data-entry-key={entryKey} aria-label={displayName}>
	<div
		class="outer"
		style:background-color={profile.outerCss}
		style:flex={`${outerFlex} 0 0`}
	>
		{#if showName}
			<p class="name">{displayName}</p>
		{/if}
	</div>
	<div
		class="inner"
		style:background-color={profile.innerCss}
		style:flex={`${innerRatio} 0 0`}
	></div>
</article>

<style>
	.color-card {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.outer {
		position: relative;
		width: 100%;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.inner {
		width: 100%;
		min-height: 0;
	}

	.name {
		margin: 0;
		padding: 0 0.75rem;
		max-width: 100%;
		box-sizing: border-box;
		text-align: center;
		font-size: clamp(0.85rem, 3.5vw, 1.05rem);
		font-weight: 600;
		color: #fff;
		text-shadow: 0 0 6px rgba(0, 0, 0, 0.85), 0 2px 4px rgba(0, 0, 0, 0.6);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		pointer-events: none;
	}
</style>