<script>
	import { goto } from "$app/navigation";
	import { showConfirmPopup } from "openguessr-ui";
	import { showProfile } from "$lib/utils/showProfile";
	import { playSound } from "$lib/utils/soundManager";
	import { blur } from "svelte/transition";
	import { formatMapNameForUrl } from "$lib/utils/idToMapName";

	let { map, showAuthor = true, forMultiplayer = false } = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
	class="map-item"
	in:blur|global
	onclick={() => {
		playSound("basic_button");
		goto("/maps/community/" + formatMapNameForUrl(map.name) + (forMultiplayer ? "?for-multiplayer=true" : ""));
	}}
	role="menu"
	tabindex="0"
>
	<h3 style:padding-inline="var(--content-margin)">{map.name}</h3>
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	{#if showAuthor}
		<p
			class="author-name"
			style:padding-inline="var(--content-margin)"
			onclick={(e) => {
				e.stopPropagation();
				showProfile(map.authorId);
			}}
		>
			by {map.author}
		</p>
	{/if}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="description-box"
		onclick={(e) => {
			e.stopPropagation();
			showConfirmPopup("About", map.description);
		}}
	>
		<p>
			{map.description?.length > 90 ? map.description.substring(0, 87) + "..." : map.description}
		</p>
	</div>
</div>

<style>
	.map-item {
		border-radius: var(--layout-margin);
		background-color: var(--box-color);
		box-shadow: var(--panel-shadow);
		padding: var(--box-margin);
		display: flex;
		flex-direction: column;
		transition:
			scale 150ms ease,
			filter 250ms ease;
		cursor: pointer;
		flex-basis: 30%;
		flex-grow: 1;
	}

	.map-item h3 {
		text-wrap: nowrap;
		text-overflow: ellipsis;
		overflow: hidden;
	}

	@media (hover: hover) {
		.map-item:hover {
			filter: brightness(0.7);
		}
	}

	.map-item:active {
		filter: brightness(0.7);
		scale: 0.95;
	}

	.author-name {
		opacity: 0.5;
		transition: opacity 250ms ease;
		overflow: hidden;
		text-overflow: ellipsis;
		width: fit-content;
		text-wrap: nowrap;
	}

	@media (hover: hover) {
		.author-name:hover {
			opacity: 0.25;
		}
	}

	.author-name:active {
		opacity: 0.25;
	}

	.description-box {
		border-radius: var(--box-margin);
		background-color: var(--box-color-dark);
		box-shadow: var(--box-shadow);
		margin-top: var(--box-margin);
		padding: var(--content-margin);
		padding-inline: var(--box-margin);
		cursor: pointer;
		flex-grow: 1;
	}

	.description-box p {
		word-break: break-word;
		overflow: hidden;
		opacity: 0.5;
		text-wrap: balance;
	}
</style>
