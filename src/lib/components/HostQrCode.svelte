<script>
	import { inviteLinksDisabled } from "$lib/stores/context-specific/platformSettingsStore";
	import { CornerDownRight, Maximize2, Minimize2 } from "@lucide/svelte";
	import { renderSVG } from "uqr";
	import { blur } from "svelte/transition";

	let { link } = $props();

	let enlarged = $state(false);
	let qrSvg = $derived(link ? renderSVG(link, { border: 0 }) : "");
</script>

{#if link && !$inviteLinksDisabled}
	<div class="qr-outer-container safe-margin-bottom" class:enlarged transition:blur={{ duration: 250 }}>
		<div class="hint">
			<p>Click to enlarge the QR code</p>
			<CornerDownRight
				size={22}
				strokeWidth={2.25}
				style="color: white; flex-shrink: 0; margin-left: var(--layout-margin);"
			/>
		</div>
		<aside class="bar-menu qr-container">
			<div class="qr-box">
				<div role="img">{@html qrSvg}</div>
			</div>
			<!-- Button for toggling size (large/small) -->
			<button class="zoom-button" onclick={() => (enlarged = !enlarged)}>
				{#if enlarged}
					<Minimize2 size={22} strokeWidth={2.25} style="z-index: 1;" />
				{:else}
					<Maximize2 size={22} strokeWidth={2.25} style="z-index: 1;" />
				{/if}
			</button>
		</aside>
	</div>
{/if}

<style>
	.qr-outer-container {
		position: fixed;
		bottom: var(--layout-margin);
		right: var(--layout-margin);
		max-width: calc(100% - var(--layout-margin) * 2);
		max-height: calc(100% - var(--layout-margin) * 2);
		width: 100px;
		height: 100px;
		align-content: end;
		transition:
			width 150ms ease,
			height 150ms ease,
			bottom 150ms ease,
			right 150ms ease;
	}

	.enlarged {
		width: 350px;
		height: 350px;
		bottom: calc(var(--box-margin) + var(--layout-margin));
		right: calc(var(--box-margin) + var(--layout-margin));
		max-width: calc(100% - (var(--box-margin) + var(--layout-margin)) * 2);
		max-height: calc(100% - (var(--box-margin) + var(--layout-margin)) * 2);
	}

	.qr-container {
		aspect-ratio: 1 / 1;
		width: 100%;
		border-radius: var(--layout-margin);
		overflow: hidden;
		position: relative;
	}

	.hint {
		position: absolute;
		bottom: 75%;
		right: 70%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--box-margin);
		rotate: -5deg;
		width: 150px;
		text-align: center;
		opacity: 0.5;
		transition: opacity 150ms ease;
	}

	.enlarged .hint {
		opacity: 0;
	}

	.qr-box {
		padding: var(--content-margin);
		background-color: white;
		border-radius: var(--panel-margin);
		overflow: hidden;
		width: 100%;
		height: 100%;
		opacity: 0.5;
		transition: opacity 150ms ease;
	}

	.enlarged .qr-box {
		opacity: 1;
	}

	.qr-box :global(svg) {
		width: 100%;
		height: 100%;
		display: block;
	}

	.zoom-button {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: flex;
		justify-content: center;
		align-items: center;
		cursor: zoom-in;
		transition: opacity 250ms ease;
		opacity: 0;
		background-color: var(--overlay-color);
	}

	@media (hover: hover) {
		.zoom-button:hover {
			opacity: 1;
		}
	}

	.zoom-button:active {
		opacity: 1;
	}

	.enlarged .zoom-button {
		cursor: zoom-out;
	}

	@media (max-width: 1000px) {
		.qr-outer-container {
			display: none;
		}
	}
</style>
