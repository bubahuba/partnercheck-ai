<script lang="ts">
	import { introColorPair, randomIntroOuterValue } from '#lib/color/introColor';

	interface Props {
		innerRatio?: number;
		/** Stagger left/right so panes do not change in lockstep. */
		phaseOffsetMs?: number;
		/** When false, animation is stopped (column has saved numbers). */
		active?: boolean;
		/** When set, hold this color instead of random cycling. */
		fixedOuter?: number | null;
	}

	let {
		innerRatio = 0.2,
		phaseOffsetMs = 0,
		active = true,
		fixedOuter = null
	}: Props = $props();

	const PACE_MS = 5000;

	let outerCss = $state('#0a0a0a');
	let innerCss = $state('#141414');
	let timer: ReturnType<typeof setInterval> | null = null;
	let timeout: ReturnType<typeof setTimeout> | null = null;

	const outerFlex = $derived(1 - innerRatio);

	function applyOuter(outerValue: number) {
		const pair = introColorPair(outerValue);
		outerCss = pair.outerCss;
		innerCss = pair.innerCss;
	}

	function pickRandom() {
		applyOuter(randomIntroOuterValue());
	}

	function stop() {
		if (timer) clearInterval(timer);
		timer = null;
		if (timeout) clearTimeout(timeout);
		timeout = null;
	}

	function startRandomCycle() {
		stop();
		pickRandom();
		const run = () => pickRandom();
		timeout = setTimeout(() => {
			timer = setInterval(run, PACE_MS);
		}, phaseOffsetMs);
	}

	$effect(() => {
		const pinned = fixedOuter;
		if (pinned != null) {
			stop();
			applyOuter(pinned);
			return;
		}

		if (!active) {
			stop();
			return;
		}

		startRandomCycle();
		return stop;
	});
</script>

<div
	class="intro"
	aria-hidden="true"
	style:--transition="{PACE_MS}ms"
>
	<div
		class="outer"
		style:background-color={outerCss}
		style:flex={`${outerFlex} 0 0`}
	></div>
	<div
		class="inner"
		style:background-color={innerCss}
		style:flex={`${innerRatio} 0 0`}
	></div>
</div>

<style>
	.intro {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: flex;
		flex-direction: column;
		min-height: 0;
		pointer-events: none;
	}

	.outer,
	.inner {
		width: 100%;
		min-height: 0;
		transition: background-color var(--transition) ease-in-out;
	}
</style>