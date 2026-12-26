<script>
	import { multiplayerStatus } from "$lib/stores/context-specific/multiplayerStore";
	import { playSound } from "$lib/utils/soundManager";
	import { joinMultiplayerRoom } from "$lib/logic/multiplayerLogic";
	import { Layers, Unplug, User } from "@lucide/svelte";
	import { blur } from "svelte/transition";
	import { onDestroy, onMount } from "svelte";
	import { fetchOpenRooms } from "$lib/logic/matchmakingLogic";
	import { idToMapName } from "$lib/utils/idToMapName";
	import { showProfile } from "$lib/utils/showProfile";
	import { tooltip, Chip, RoomCodeInput } from "openguessr-ui";

	let roomCodeInput = $derived(segments.slice(0, 3).join("") + segments.slice(3, 6).join(""));
	let openRooms = $state([]);
	let segments = $state(["", "", "", "", "", ""]); // 6 segments for XXX-XXX

	let fetchRoomsInterval;

	onMount(async () => {
		clearInterval(fetchRoomsInterval);
		const rooms = await fetchOpenRooms();
		openRooms = rooms?.rooms;
		fetchRoomsInterval = setInterval(async () => {
			const rooms = await fetchOpenRooms();
			openRooms = rooms?.rooms;
		}, 10000);
	});

	onDestroy(() => {
		clearInterval(fetchRoomsInterval);
	});
</script>

<svelte:head>
	<title>Join</title>
</svelte:head>

<div class="main-container">
	<div class="controls-area">
		<div class="multiplayer-join-field">
			<p class="multiplayer-input-info">{$multiplayerStatus || ""}</p>
			<RoomCodeInput bind:segments />
		</div>
		<div class="bar-menu join-button-container">
			<button
				id="multiplayer-join"
				class="standard-button large"
				disabled={roomCodeInput.length !== 6}
				onclick={() => {
					playSound("start_button");
					joinMultiplayerRoom(roomCodeInput);
				}}>Join</button
			>
		</div>
	</div>
</div>

{#if openRooms?.length > 0}
	<p class="open-room-title" transition:blur>Public rooms</p>
	<div class="open-room-box of-top of-bottom of-length-2" transition:blur>
		{#each openRooms as room}
			<div class="open-room-item bright-soft" transition:blur>
				<div class="room-item-info-container of-left of-right">
					<Chip mutedOpacity={false}>
						<Layers size={18} strokeWidth={2.5} style="margin-right: var(--content-margin); margin-left: 3px;" />
						{idToMapName(room?.map)}
					</Chip>
					<Chip mutedOpacity={false} onclick={() => showProfile(room?.user_id)}>
						<User size={18} strokeWidth={2.5} style="margin-right: 2px;" />
						{room?.user_name}
					</Chip>
				</div>
				<button
					class="standard-button bright"
					{@attach tooltip({ text: "Join" })}
					onclick={() => {
						playSound("basic_button");
						const code = room?.code;
						if (!code) return console.warn("Roomcode is not set.");
						for (let i = 0; i < 6; i++) {
							segments[i] = code[i] || "";
						}
						joinMultiplayerRoom(code);
					}}
				>
					<Unplug strokeWidth={2} size={22} style="margin-bottom: -3px;" />
				</button>
			</div>
		{/each}
	</div>
{/if}

<style>
	.main-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: end;
		min-height: calc(50dvh - env(safe-area-inset-top) / 2 - var(--menu-padding-top) - var(--layout-margin) + 201px);
	}

	.open-room-title {
		max-width: calc(400px - var(--box-margin));
		margin-inline: auto;
		width: calc(100% - var(--box-margin));
		margin-top: var(--layout-spacer);
		opacity: 0.5;
	}

	.open-room-box {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-around;
		align-items: center;
		gap: var(--layout-margin);
		margin-inline: auto;
		margin-top: var(--box-margin);
		max-width: 400px;
		width: 100%;
		max-height: 275px;
		margin-bottom: var(--layout-spacer);
		overflow-y: auto;
		scrollbar-width: none;
	}

	.open-room-item {
		box-shadow: var(--panel-shadow);
		border: none;
		border-radius: var(--box-margin);
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: var(--panel-margin);
		padding-left: var(--layout-margin);
		flex-grow: 1;
		width: 100%;
		opacity: 0.5;
		transition: opacity 250ms ease;
		overflow: hidden;
		gap: var(--panel-margin);
	}

	.room-item-info-container {
		gap: var(--panel-margin);
		display: flex;
		align-items: center;
		overflow: hidden;
		padding-bottom: 3px;
		padding-top: 3px;
		overflow-x: auto;
		scrollbar-width: none;
	}

	@media (hover: hover) {
		.open-room-item:hover {
			opacity: 1;
		}
	}

	@media (hover: none) {
		.open-room-item {
			opacity: 1;
		}
	}

	.controls-area {
		display: flex;
		align-items: center;
		flex-direction: column;
		width: 100%;
		max-width: 320px;
		margin-block: var(--layout-spacer);
	}

	.multiplayer-join-field {
		justify-content: center;
		align-items: center;
		flex-direction: column;
		flex-wrap: wrap;
		display: flex;
		gap: var(--box-margin);
		width: 300px;
	}

	.join-button-container {
		box-shadow: var(--panel-shadow);
		background-color: var(--box-color);
		margin-top: calc(var(--layout-margin) + var(--box-margin));
		border-radius: var(--layout-margin);
	}

	#multiplayer-join {
		padding-inline: 50px;
	}

	.multiplayer-input-info {
		padding: 0;
		overflow: hidden;
		width: calc(100% - 10px);
		text-overflow: ellipsis;
		opacity: 0.5;
	}
</style>
