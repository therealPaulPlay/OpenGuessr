<script>
	import { goto } from "$app/navigation";
	import { mapPickerFunctions, pickedMap } from "$lib/stores/context-specific/mapPickerStore";
	import { defaultMap } from "$lib/stores/context-specific/officialMapsStore";
	import { idToMapName } from "$lib/utils/idToMapName";
	import { playSound } from "$lib/utils/soundManager";
	import { ArrowRightLeft } from "@lucide/svelte";
	import { onMount } from "svelte";

	let { initialMap = $defaultMap, pickerFunctions } = $props();

	// Set store to prop
	$effect(() => {
		$mapPickerFunctions = pickerFunctions;
	});

    // Reset pickedMap store to initial map
	onMount(() => {
		$pickedMap = initialMap;
	});
</script>

<div class="selected-map-field bright-soft">
	<p class="map-display bright-soft">
		{idToMapName(initialMap)}
	</p>
	<button
		class="standard-button bright"
		onclick={() => {
			playSound("basic_button");
			$mapPickerFunctions.start?.();
			goto("/maps?for-picker=true");
		}}><ArrowRightLeft size={17} strokeWidth={2} /></button
	>
</div>

<style>
	.selected-map-field {
		display: flex;
		gap: var(--box-margin);
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
		justify-content: left;
		padding: var(--panel-margin);
		width: fit-content;
		align-items: center;
		flex-wrap: wrap;
	}

	.map-display {
		box-shadow: var(--bulb-shadow);
		padding: var(--content-margin);
		padding-left: var(--box-margin);
		padding-right: var(--box-margin);
		text-align: center;
		border-radius: var(--content-margin);
		font-size: 20px;
		min-width: 75px;
		margin-left: calc(var(--box-margin) - var(--panel-margin));
	}
</style>
