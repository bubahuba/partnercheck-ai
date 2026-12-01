<script lang="ts">
	import { onMount } from 'svelte';
	import { trackEvent } from '#lib/analytics';

	const DISMISS_KEY = 'partnercheck_pwa_install_dismissed_v1';

	let deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
	let visible = $state(false);
	let installed = $state(false);

	function isStandalone(): boolean {
		if (typeof window === 'undefined') return false;
		return (
			window.matchMedia('(display-mode: standalone)').matches ||
			// @ts-expect-error iOS Safari
			window.navigator.standalone === true
		);
	}

	onMount(() => {
		if (isStandalone()) {
			installed = true;
			return;
		}
		if (localStorage.getItem(DISMISS_KEY) === '1') return;

		const onBip = (e: Event) => {
			e.preventDefault();
			deferredPrompt = e as BeforeInstallPromptEvent;
			visible = true;
		};

		window.addEventListener('beforeinstallprompt', onBip);
		window.addEventListener('appinstalled', () => {
			installed = true;
			visible = false;
			deferredPrompt = null;
			trackEvent('pwa-installed');
		});

		return () => {
			window.removeEventListener('beforeinstallprompt', onBip);
		};
	});

	async function install() {
		const prompt = deferredPrompt;
		if (!prompt) return;
		await prompt.prompt();
		const choice = await prompt.userChoice;
		if (choice.outcome === 'accepted') {
			trackEvent('pwa-install-accepted');
		} else {
			trackEvent('pwa-install-dismissed');
		}
		deferredPrompt = null;
		visible = false;
	}

	function dismiss() {
		localStorage.setItem(DISMISS_KEY, '1');
		visible = false;
		trackEvent('pwa-install-banner-closed');
	}
</script>

{#if visible && !installed}
	<div class="banner" role="region" aria-label="Install app">
		<p class="copy" data-translate-ui>
			Install PartnerCheck for quick access from your home screen.
		</p>
		<div class="actions">
			<button type="button" class="primary" data-translate-ui onclick={install}>Install</button>
			<button type="button" class="ghost" data-translate-ui onclick={dismiss}>Not now</button>
		</div>
	</div>
{/if}

<style>
	.banner {
		position: fixed;
		left: 50%;
		bottom: max(5.5rem, calc(env(safe-area-inset-bottom) + 4.5rem));
		transform: translateX(-50%);
		z-index: 25;
		width: min(22rem, calc(100% - 1.5rem));
		padding: 0.85rem 1rem;
		border-radius: 0.85rem;
		border: 1px solid rgba(255, 255, 255, 0.18);
		background: rgba(18, 18, 22, 0.94);
		color: #f2f2f5;
		box-shadow: 0 10px 32px rgba(0, 0, 0, 0.45);
		backdrop-filter: blur(12px);
	}

	.copy {
		margin: 0 0 0.65rem;
		font-size: 0.88rem;
		line-height: 1.4;
	}

	.actions {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
	}

	.primary,
	.ghost {
		border-radius: 0.5rem;
		padding: 0.4rem 0.85rem;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.primary {
		border: none;
		background: #fff;
		color: #111;
		font-weight: 600;
	}

	.ghost {
		border: 1px solid rgba(255, 255, 255, 0.22);
		background: transparent;
		color: rgba(255, 255, 255, 0.88);
	}
</style>