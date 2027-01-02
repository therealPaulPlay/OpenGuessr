<script>
	import { tournamentCreationPopup } from "$lib/stores/uiStore";
	import { playSound } from "$lib/utils/soundManager";
	import { ArrowLeft } from "@lucide/svelte";
	import { Popup, Ticker } from "openguessr-ui";
	import { fade } from "svelte/transition";
	import MapPicker from "./MapPicker.svelte";
	import { goto } from "$app/navigation";
	import { defaultMap } from "$lib/stores/context-specific/officialMapsStore";

	const TOTAL_SLIDES = 4;

	// State
	let slide = $state(1);

	// Inputs
	let tournamentName = $state(null);
	let tournamentPrize = $state(250);
	let tournamentMap = $state($defaultMap);

	// Date picker
	// Min
	let minDate = new Date();
	minDate.setDate(minDate.getDate() + 1);
	const minDateString = minDate.toISOString().split("T")[0];

	// Max
	let maxDate = new Date();
	maxDate.setDate(maxDate.getDate() + 30);
	const maxDateString = maxDate.toISOString().split("T")[0];
</script>

<Popup
	bind:open={$tournamentCreationPopup}
	verySlim={true}
	onuserclose={() => {
		slide = 1;
		tournamentName = null;
		tournamentPrize = 250;
		tournamentMap = $defaultMap;
	}}
>
	<div class="popup-title">
		<h1>Create a tournament</h1>
	</div>

	<!-- Form slides -->
	<div class="slide-container">
		{#if slide === 1}
			<div in:fade={{ duration: 150 }}>
				<label class="input-label" for="name-input">Name</label>
				<input
					id="name-input"
					class="input-with-padding"
					type="text"
					placeholder="Awesome tournament"
					maxlength="25"
					bind:value={tournamentName}
				/>
			</div>
		{/if}

		{#if slide === 2}
			<div in:fade={{ duration: 150 }}>
				<p class="input-label">Prize</p>
				<Ticker
					maximum={1000}
					minimum={250}
					note="tokens"
					initialValue={tournamentPrize}
					step={50}
					minValueWidth="60px"
					bind:value={tournamentPrize}
					onchange={() => playSound("change_value")}
				/>
				<p class="input-subtitle">
					<span style:opacity="0.5">You'll be charged the prize plus a </span>
					<span style:opacity="0.75"
						>50<img class="token-icon-white" alt="token" src="/img/token_icon_white.png" /></span
					>
					<span style:opacity="0.5">creation fee.</span>
				</p>
			</div>
		{/if}

		{#if slide === 3}
			<div in:fade={{ duration: 150 }}>
				<p class="input-label">Map</p>
				<MapPicker
					initialMap={tournamentMap}
					pickerFunctions={{
						start: () => {
							$tournamentCreationPopup = false;
						},
						value: (value) => {
							tournamentMap = value;
						},
						end: () => {
							goto("/multiplayer");
							$tournamentCreationPopup = true;
							slide = 3;
						},
					}}
				/>
				<p class="input-subtitle" style:opacity="0.5">Locations will be generated automatically from this map.</p>
			</div>
		{/if}

		{#if slide === 4}
			<div in:fade={{ duration: 150 }}>
				<label class="input-label" for="tournament-date">Date & time</label>
				<input
					type="datetime-local"
					class="input-with-padding"
					id="tournament-date"
					name="Tournament"
					value={Date.now()}
					min={minDateString}
					max={maxDateString}
				/>
			</div>
		{/if}
	</div>

	<!-- Step controls -->
	<div class="button-box">
		<button
			class="standard-button large bright center-button"
			disabled={slide <= 1}
			onclick={() => {
				playSound("basic_button");
				slide--;
			}}><ArrowLeft size={22} strokeWidth="2.25" /></button
		>
		<button
			class="standard-button large bright"
			onclick={() => {
				playSound("basic_button");
				if (slide < TOTAL_SLIDES) slide++;
				else {
					// TODO: Submit api request here, only close if it went through otherwise show error
					$tournamentCreationPopup = false;
				}
			}}>{slide < TOTAL_SLIDES ? "Next" : "Create"}</button
		>
	</div>
</Popup>

<style>
	.button-box {
		display: flex;
		justify-content: end;
		gap: var(--layout-margin);
		margin-top: var(--layout-margin);
	}

	.center-button {
		display: flex;
		align-items: center;
	}

	.slide-container {
		min-height: 165px;
	}

	.slide-container :global(.info-banner-margin-bottom) {
		margin-bottom: var(--layout-margin);
	}

	.input-with-padding {
		padding: var(--content-margin);
		padding: var(--content-margin) var(--box-margin);
		width: fit-content;
		max-width: 100%;
	}

	.input-label {
		font-size: 22px;
		opacity: 0.5;
		margin-bottom: var(--box-margin);
		display: block;
	}

	.token-icon-white {
		width: 22px;
		height: 22px;
		user-select: none;
		pointer-events: none;
		margin-bottom: -3px;
		margin-left: 2px;
	}

	.input-subtitle {
		margin-top: var(--layout-margin);
		width: fit-content;
		max-width: 250px;
		margin-left: var(--content-margin);
	}
</style>
