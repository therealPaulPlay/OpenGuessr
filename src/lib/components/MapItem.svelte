<script>
	import { ExternalLink, Play } from "@lucide/svelte";

	let {
		name,
		imgUrl = null,
		author = null,
		selected = false,
		compact = false,
		slim = false,
		animate = false,
		onclick,
		loadMore = false,
		chip,
		cover,
		children,
		link = false,
		disabled = false,
		id,
		href,
	} = $props();
</script>

<svelte:element
	this={href ? "a" : "div"}
	{href}
	class="map-item standard-button bright-soft"
	class:map-item-slim={slim}
	class:map-item-animate={animate}
	class:map-item-compact={compact}
	class:map-item-load-more={loadMore}
	class:selected-map-item={selected}
	class:disabled
	{id}
	role={href ? "" : "button"}
	tabindex={href ? undefined : 0}
	onclick={(event) => {
		if (href) event.preventDefault(); // Href is only for crawlers
		if (disabled) return;
		onclick?.(event);
	}}
>
	{#if imgUrl}
		<div class="image-container">
			<div class="play-map-cover">
				{#if !link}
					<Play size={28} strokeWidth={1.75} style="filter: drop-shadow(0 0 5px rgba(0, 0, 0, 1))" />
				{:else}
					<ExternalLink size={28} strokeWidth={1.75} style="filter: drop-shadow(0 0 5px rgba(0, 0, 0, 1))" />
				{/if}
			</div>
			<img class="map-cover-image" src={imgUrl} alt="map cover" />
		</div>
	{:else if cover}
		<div class="map-cover-placeholder">{@render cover()}</div>
	{/if}
	<div class="map-info" class:map-info-flex={chip}>
		<p class="map-name">{name}</p>
		{#if author}
			<p class="map-author">by {author}</p>
		{/if}
		{@render chip?.()}
	</div>
	{@render children?.()}
</svelte:element>

<style>
	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.map-item {
		display: flex;
		flex-wrap: wrap;
		gap: var(--box-margin);
		justify-content: space-between;
		box-shadow: var(--panel-shadow);
		text-decoration: none;
		align-items: center;
		border-radius: var(--layout-margin);
		padding: var(--box-margin);
		text-align: start;
		min-width: 300px;
		flex-grow: 1;
		flex-basis: 30%;
		overflow: hidden;
		width: 100%;
		height: unset;
		border: none;
	}

	.map-item-animate {
		animation: fadeIn 250ms ease-in-out;
		flex-wrap: nowrap;
	}

	.map-item-slim {
		min-width: 150px;
		flex-basis: 15%;
	}

	.map-item-load-more {
		justify-content: center;
		gap: var(--content-margin);
		min-height: 71px;
	}

	.map-item-load-more .map-info {
		flex-grow: 0;
		padding-left: 0;
	}

	.selected-map-item {
		background-color: rgba(255, 255, 255, 0.25);
	}

	.map-cover-image {
		display: block;
		width: 100%;
		aspect-ratio: 16/9;
		object-fit: cover;
		border-radius: var(--panel-margin);
		pointer-events: none;
		user-select: none;
		/* To hide the alt text during load */
		color: transparent;
	}

	.map-item-compact .map-cover-image {
		border-radius: var(--content-margin);
	}

	.map-cover-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		aspect-ratio: 16/9;
		border-radius: var(--panel-margin);
		background-color: rgba(255, 255, 255, 0.1);
	}

	.map-item-compact .map-cover-placeholder {
		border-radius: var(--content-margin);
	}

	.map-info {
		flex-grow: 1;
		padding-left: var(--content-margin);
		min-width: 0;
	}

	.map-info-flex {
		display: flex;
		gap: var(--box-margin);
		overflow: hidden;
		margin-top: calc(-1 * var(--box-margin));
		margin-bottom: calc(-1 * var(--box-margin));
		padding: var(--box-margin);
		padding-inline: inherit;
	}

	.map-name {
		font-size: 22px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.map-author {
		font-size: 20px;
		color: rgba(255, 255, 255, 0.5);
		overflow: hidden;
		max-width: 150px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.map-item-compact {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: stretch;
		justify-content: flex-start;
		gap: var(--content-margin);
		padding: var(--content-margin);
		min-width: 140px;
		flex-basis: 0;
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
	}

	.map-item-compact .map-cover-image,
	.map-item-compact .map-cover-placeholder {
		flex-grow: 1;
		min-height: 0;
	}

	.map-item-compact .map-info {
		flex-grow: 0;
		padding-inline: var(--content-margin);
		padding-bottom: 2px;
	}

	.image-container {
		position: relative;
		width: 100%;
		aspect-ratio: 16/9;
	}

	@media (hover: hover) {
		.map-item:not(.disabled):hover .play-map-cover {
			opacity: 1;
		}
	}

	.play-map-cover {
		display: flex;
		justify-content: center;
		align-items: center;
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.5);
		border-radius: var(--panel-margin);
		opacity: 0;
		transition: opacity 250ms ease;
	}

	.map-item-compact .play-map-cover {
		border-radius: var(--content-margin);
	}

	.disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
