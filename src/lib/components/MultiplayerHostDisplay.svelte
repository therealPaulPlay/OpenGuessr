<script>
	import { isAuthenticated } from "$lib/stores/accountStore";
	import {
		participantCount,
		loadedFriendsData,
		multiplayerGroupedSortedPlayers,
		roomCode,
		socket,
		teamAmount,
	} from "$lib/stores/context-specific/multiplayerStore";
	import { crazyGames, inviteLinksDisabled, mobile } from "$lib/stores/context-specific/platformSettingsStore";
	import { loadFriends, sendMatchInvite } from "$lib/logic/friendAPI";
	import { showProfile } from "$lib/utils/showProfile";
	import { showNotification, tooltip, showErrorPopup } from "openguessr-ui";
	import { playSound } from "$lib/utils/soundManager";
	import { copyShareLink } from "$lib/utils/copyShareLink";
	import { Eye, Link, Send, Share2, UsersRound } from "@lucide/svelte";
	import { submitRoomCode } from "$lib/logic/matchmakingLogic.js";
	import { page } from "$app/state";
	import { get } from "svelte/store";
	import { onDestroy } from "svelte";
	import { blur, slide } from "svelte/transition";
	import { multiplayer } from "$lib/stores/modeStore";
	import HostQrCode from "./HostQrCode.svelte";

	let {
		showOpenRoom = true,
		startDisabledCondition,
		startFunction = () => console.warn("No start function passed!"),
		allowTeamControls = true,
	} = $props();

	let roomOpened = $state(false);

	// Truncate name
	function truncatePlayerName(text, max = 10) {
		return text?.length > max ? text?.slice(0, max) + "…" : text;
	}

	// Move player to different team
	async function updatePlayerTeam(playerId, newTeamIndex) {
		try {
			await get(socket)?.sendRequest("updateTeam", { newTeamIndex: parseInt(newTeamIndex), playerClientId: playerId });
		} catch (error) {
			if (get(multiplayer)) {
				showErrorPopup(
					"Failed to update player's team",
					"An error occurred trying to update the player's team index.",
					error.message,
				);
			}
			console.error("Error updating team:", error);
		}
	}

	// Refresh friends periodically
	let friendsRefreshInterval;

	$effect(() => {
		$isAuthenticated;

		loadFriends();
		clearInterval(friendsRefreshInterval);

		// Re-fetch friends every X seconds
		friendsRefreshInterval = setInterval(() => {
			loadFriends();
		}, 15_000);
	});

	onDestroy(() => {
		clearInterval(friendsRefreshInterval);
	});

	// Use regular or Crazy Games link for invitation
	let inviteLink = $derived.by(() => {
		if (!$roomCode) return null;
		return $crazyGames
			? window.CrazyGames.SDK.game.inviteLink({ join: $roomCode })
			: page.url.origin + "/?join=" + $roomCode;
	});
</script>

<!-- Room code-->
<div class="multiplayer-host-settings no-gap">
	<p class="code-display-text">Join with code</p>
	<h1 id="room-code-display">
		{$roomCode?.slice(0, 3) || "..."}<span style="opacity: 50%; font-size: 40px;">-</span>{$roomCode?.slice(3) || "..."}
	</h1>
</div>

<!-- Team and player display -->
<div class="multiplayer-host-settings teams-display">
	{#if $teamAmount === 1 || !$multiplayerGroupedSortedPlayers?.length}
		{const connectedPlayers = $derived($multiplayerGroupedSortedPlayers.filter((p) => !p.disconnected))}
		<p class="player-box-element">
			<span>No team:</span>
			{#if connectedPlayers.length > 0}
				{#each connectedPlayers as player, i}
					<span class="player-name-inline"
						>{truncatePlayerName(player.username)}{#if i < connectedPlayers.length - 1}<span>,&nbsp;</span>{/if}
					</span>
				{/each}
			{:else}
				<span class="team-empty">No players</span>
			{/if}
		</p>
	{:else}
		{#each Object.values($multiplayerGroupedSortedPlayers) as team}
			{const teamIndex = $derived(team.teamIndex)}
			{const connectedTeamPlayers = $derived(team.players?.filter((p) => !p.disconnected) ?? [])}
			<p class="player-box-element player-box-teams">
				<span>{`Team ${teamIndex + 1}:`}</span>
				{#if connectedTeamPlayers.length > 0}
					{#each connectedTeamPlayers as player, i (player.clientId)}
						<span class="player-name-inline">
							{truncatePlayerName(player.username)}
							<select
								name="teams"
								class="team-selector standard-button dark"
								disabled={!allowTeamControls}
								onchange={(e) => {
									playSound("basic_button");
									updatePlayerTeam(player.clientId, e.target.value);
								}}
							>
								<!-- Generate select options for every team -->
								{#each Object.values($multiplayerGroupedSortedPlayers) as teamObject}
									{const index = $derived(teamObject.teamIndex)}
									<option value={index} selected={player.teamIndex == index}>Team {index + 1}</option>
								{/each}
							</select>{#if i < connectedTeamPlayers.length - 1}<span>,&nbsp;</span>{/if}
						</span>
					{/each}
				{:else}
					<span class="team-empty">No players</span>
				{/if}
			</p>
		{/each}
	{/if}
	<p id="small-join-counter" class="bright-soft">
		<span style:opacity="0.5">
			<UsersRound strokeWidth={2.25} size={20} style="margin-bottom: -2px; margin-right: 2px;" />
			{$participantCount ?? "?"}
		</span>
	</p>
</div>

<!-- Friend invite display -->
{#if $loadedFriendsData && $loadedFriendsData.filter((value) => value.online)?.length >= 1}
	<div class="multiplayer-host-settings" transition:slide>
		<div class="room-creation-friends-box of-top of-bottom">
			<!-- online players will be added here programmatically -->
			{#each $loadedFriendsData.filter((value) => value.online) as entry}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<div
					class="standard-button room-creation-friend-item bright-soft"
					transition:blur
					role="menu"
					tabindex="0"
					onclick={() => {
						showProfile(entry.id);
					}}
				>
					<p class="friends-room-entry-text">{entry.user_name}</p>
					<button
						class="standard-button bright send-invite-button"
						{@attach tooltip({ text: "Invite" })}
						onclick={(e) => {
							e.stopPropagation();
							playSound("basic_button");
							sendMatchInvite(entry.id);
						}}
					>
						<Send strokeWidth={2.25} size={20} style="margin-bottom: -2px;" />
					</button>
				</div>
			{/each}
		</div>
	</div>
{/if}

<!-- Button area -->
<div class="multiplayer-host-submit-area bar-menu">
	<button
		id="roomcode-link"
		class="large standard-button bright"
		{@attach tooltip({ text: "Share link" })}
		disabled={!$roomCode || $inviteLinksDisabled}
		onclick={() => {
			playSound("basic_button");
			copyShareLink(inviteLink);
		}}
	>
		{#if $mobile}
			<Share2 strokeWidth={2.25} size={20} style="margin-bottom: -2px; margin-right: 1px;" />
		{:else}
			<Link strokeWidth={2.25} size={20} style="margin-bottom: -2px;" />
		{/if}
	</button>
	{#if showOpenRoom}
		<button
			class="standard-button bright large"
			{@attach tooltip({ text: "List room publicly" })}
			disabled={!$roomCode || roomOpened || !$isAuthenticated}
			onclick={async () => {
				playSound("basic_button");
				await submitRoomCode("open-room");
				roomOpened = true;
				showNotification("Room is now publicly listed.");
			}}
		>
			<Eye strokeWidth={2.25} size={20} style="margin-bottom: -2px;" />
		</button>
	{/if}
	<button
		id="multiplayer-host"
		class="standard-button large"
		disabled={startDisabledCondition}
		onclick={() => {
			playSound("basic_button");
			startFunction?.();
		}}>Start</button
	>
</div>

<HostQrCode link={inviteLink} />

<style>
	.multiplayer-host-submit-area {
		display: flex;
		justify-content: center;
		align-items: center;
		box-shadow: var(--panel-shadow);
		background-color: var(--box-color);
		border-radius: var(--layout-margin);
	}

	.multiplayer-host-settings {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-around;
		align-items: center;
		gap: var(--box-margin);
		background-color: var(--box-color);
		border-radius: var(--layout-margin);
		padding: var(--box-margin);
		padding-top: var(--box-margin);
		padding-bottom: var(--box-margin);
		box-shadow: var(--panel-shadow);
		width: 100%;
	}

	.code-display-text {
		opacity: 0.5;
		width: 100%;
		text-align: center;
	}

	.send-invite-button {
		padding: 0;
		padding-inline: var(--content-margin);
		height: 35px !important;
	}

	.room-creation-friend-item {
		border: none;
		border-radius: var(--box-margin);
		display: flex;
		height: fit-content;
		justify-content: space-between;
		align-items: center;
		padding: var(--panel-margin);
		flex-grow: 1;
		box-shadow: var(--box-shadow);
		overflow: hidden;
	}

	.teams-display {
		position: relative;
		font-size: 22px;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.player-box-element {
		width: calc(100% - 120px);
		text-align: center;
	}

	.player-box-element span {
		color: rgba(255, 255, 255, 0.5) !important;
	}

	.player-box-element.player-box-teams {
		margin-bottom: 2px;
		line-height: 32px;
	}

	.player-name-inline {
		display: inline-block;
	}

	.team-selector {
		padding: 0px 4px;
		vertical-align: 2px;
		min-height: var(--content-margin);
		font-size: 18px;
		margin-right: 2px;
		height: unset;
	}

	.team-empty {
		opacity: 0.75;
	}

	.friends-room-entry-text {
		padding-inline: var(--box-margin);
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 170px;
	}

	.room-creation-friends-box {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		max-height: 135px;
		scrollbar-width: none;
		overflow: auto;
		gap: var(--box-margin);
		width: 100%;
		transition: max-height 250ms ease;
	}

	#small-join-counter {
		position: absolute;
		box-shadow: var(--bulb-shadow);
		top: var(--content-margin);
		right: var(--content-margin);
		padding: var(--content-margin);
		padding-inline: var(--panel-margin);
		height: 37px;
		border-radius: var(--box-margin);
		text-align: center;
		font-size: 22px;
		text-overflow: ellipsis;
		overflow: hidden;
	}

	#room-code-display {
		font-size: 40px;
		min-width: 75%;
		text-align: center;
		user-select: text;
		-webkit-user-select: text;
	}

	.no-gap {
		gap: unset;
	}
</style>
