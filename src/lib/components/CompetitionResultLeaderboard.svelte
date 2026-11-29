<script>
	import { onMount } from "svelte";
	import SupporterTag from "./SupporterTag.svelte";
	import { showProfile } from "$lib/utils/showProfile";
	import { showErrorPopup, TitleSeparator } from "openguessr-ui";
	import { Link, Share2 } from "@lucide/svelte";
	import { copyShareLink } from "$lib/utils/copyShareLink";
	import { playSound } from "$lib/utils/soundManager";
	import { page } from "$app/state";
	import { mobile } from "$lib/stores/context-specific/platformSettingsStore";
	import { isAuthenticated } from "$lib/stores/accountStore";
	import { apiUrl } from "$lib/stores/context-specific/apiConfigStore";

	let { leaderboardName = $bindable(), competitionId, inPage = false } = $props();

	let leaderboardEntries = $state([]);
	let friendsEntries = $state([]);
	let showInvite = $state(false);

	async function loadLeaderboardFromServer(id) {
		try {
			const userId = localStorage.getItem("id");
			const url = $apiUrl + "/competitions/leaderboard/" + id + (userId ? "?id=" + userId : "");

			const response = await fetch(url, {
				method: "GET",
			});

			if (response.ok) {
				const data = await response.json();
				leaderboardEntries = data.leaderboard;
				friendsEntries = data?.friendsLeaderboard || [];
				leaderboardName = data.name;
				showInvite = !data.expired;
			} else {
				let responseData = null;

				try {
					responseData = await response.json();
				} catch {}

				if (responseData?.error) {
					showErrorPopup("Leaderboard load failed", "An error occurred loading a leaderboard", responseData.error);
				} else {
					showErrorPopup(
						"Unknown error loading a leaderboard",
						"An unknown erorr occurred loading a leaderboard.",
						"Request failed with status " + response.status + ".",
					);
				}
			}
		} catch (error) {
			console.error("Error occurred during leaderboard load: ", error);
		}
	}

	// Reset state and load leaderboard
	onMount(() => {
		leaderboardEntries = null;
		friendsEntries = null;
		leaderboardName = "";
		showInvite = false;
		loadLeaderboardFromServer(competitionId);
	});
</script>

{const showYouAndFriendsSection = $derived(showInvite || friendsEntries?.length > 0)}
{#if showYouAndFriendsSection}
	<TitleSeparator text="You & friends" class={inPage ? "no-margin-top" : ""} />
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	{#if !$isAuthenticated}
		<div class="friends-not-played-container">
			<p class="friends-not-played" style:text-align="center">Sign up to compete with friends!</p>
		</div>
	{:else}
		{#if friendsEntries?.length > 0}
			<div class="ranking-display" style:margin-bottom="var(--box-margin)">
				<div class="ranking-display-scroll ranking-display-scroll-short of-top of-bottom">
					{#each friendsEntries as entry}
						<div class="rank-item" class:rank-you={entry.id == localStorage.getItem("id")}>
							<p>#{entry.position}</p>
							<p
								class="center-entry"
								onclick={() => {
									showProfile(entry.id);
								}}
							>
								{entry.userName}
								{#if entry.supporter_level > 0}
									<SupporterTag />
								{/if}
							</p>
							<p>{entry.score.toLocaleString()} Pts.</p>
						</div>
					{/each}
				</div>
			</div>
		{/if}
		{#if showInvite}
			<div class="friends-not-played-container">
				<p class="friends-not-played">Invite friends to enter this competition.</p>
				<button
					class="standard-button bright"
					onclick={() => {
						playSound("basic_button");
						copyShareLink(page.url.origin + "/competitions?enter=" + competitionId);
					}}
				>
					{#if $mobile}
						Share link<Share2
							size={20}
							strokeWidth={2.25}
							style="margin-bottom: -2px; margin-left: var(--content-margin);"
						/>
					{:else}
						Copy link<Link
							size={20}
							strokeWidth={2.25}
							style="margin-bottom: -2px; margin-left: var(--content-margin);"
						/>
					{/if}
				</button>
			</div>
		{/if}
	{/if}
	<TitleSeparator text="All" />
{/if}
<div class="ranking-display">
	<div
		class="ranking-display-scroll of-top of-bottom"
		style:max-height={inPage && showYouAndFriendsSection ? "" : inPage ? "300px" : "400px"}
	>
		{#if leaderboardEntries?.length > 0}
			{#each leaderboardEntries as entry}
				<div class="rank-item" class:rank-you={entry.id == localStorage.getItem("id")}>
					<p>#{entry.position}</p>
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
					<p
						class="center-entry"
						onclick={() => {
							showProfile(entry.id);
						}}
					>
						{entry.userName}
						{#if entry.supporter_level > 0}
							<SupporterTag />
						{/if}
					</p>
					<p>{entry.score.toLocaleString()} Pts.</p>
				</div>
			{/each}
		{:else}
			<div class="empty-leaderboard-box">
				{#if leaderboardEntries}
					<p class="error-text">No entries yet.</p>
				{:else}
					<p class="error-text">Loading...</p>
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.error-text {
		width: 100%;
		text-align: center;
		opacity: 0.5;
		margin-top: var(--layout-margin);
	}

	.empty-leaderboard-box {
		height: 350px;
		width: 100%;
		display: flex;
		align-items: center;
	}

	.ranking-display {
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
		width: 100%; /* Fix for Safari */
		background-color: var(--box-color);
		padding: var(--box-margin);
		position: relative;
	}

	.ranking-display-scroll {
		overflow-x: hidden;
		overflow-y: auto;
		gap: var(--box-margin);
		display: flex;
		scrollbar-width: none;
		width: 100%;
		flex-direction: column;
		border-radius: var(--content-margin);
	}

	.ranking-display-scroll-short {
		max-height: 165px;
	}

	.rank-item {
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		border-radius: var(--content-margin);
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: var(--content-margin);
		padding-inline: var(--box-margin);
		gap: var(--box-margin);
	}

	.rank-item p {
		text-wrap: nowrap;
	}

	.rank-you {
		background-color: rgba(255, 255, 255, 0.2);
		box-shadow: var(--bulb-shadow);
	}

	.center-entry {
		width: 50%;
		text-align: center;
		transition: opacity 250ms ease;
		cursor: pointer;
		user-select: none;
		mask-image: linear-gradient(to right, transparent, black 0%, black 90%, transparent);
	}

	.center-entry:hover {
		opacity: 0.5;
	}

	.friends-not-played {
		opacity: 0.5;
		padding-inline: var(--content-margin);
		flex-grow: 100;
	}

	.friends-not-played-container {
		display: flex;
		justify-items: center;
		align-items: center;
		gap: var(--box-margin);
		border-radius: var(--box-margin);
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		padding: var(--box-margin);
		flex-wrap: wrap;
	}

	.friends-not-played-container button {
		margin-left: auto;
		flex-grow: 1;
	}

	:global(.no-margin-top) {
		margin-top: 0 !important;
	}
</style>
