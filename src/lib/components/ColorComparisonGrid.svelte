<script lang="ts">
	import type { PersonColorProfile } from '#lib/color/phoneColor';

	interface Props {
		personA: PersonColorProfile;
		personB: PersonColorProfile;
		innerRatio?: number;
	}

	let { personA, personB, innerRatio = 0.22 }: Props = $props();
</script>

<div class="grid" aria-hidden="true">
	<div class="column">
		<div class="outer" style:background-color={personA.outerCss} style:flex={`${1 - innerRatio} 0 0`}></div>
		<div class="inner" style:background-color={personA.innerCss} style:flex={`${innerRatio} 0 0`}></div>
	</div>
	<div class="column">
		<div class="outer" style:background-color={personB.outerCss} style:flex={`${1 - innerRatio} 0 0`}></div>
		<div class="inner" style:background-color={personB.innerCss} style:flex={`${innerRatio} 0 0`}></div>
	</div>
</div>

<style>
	.grid {
		position: fixed;
		inset: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		z-index: 0;
	}

	.column {
		display: flex;
		flex-direction: column;
		min-height: 100%;
	}

	.outer,
	.inner {
		width: 100%;
		min-height: 0;
	}
</style>