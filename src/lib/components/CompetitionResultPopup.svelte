<script>
	import { Popup, Tabs, Chip } from "openguessr-ui";
	import { competitionResultPopup } from "$lib/stores/uiStore";
	import {
		competitionResultId,
		competitionResultRating,
		dailyCompetitions,
	} from "$lib/stores/context-specific/competitionStore";
	import { apiUrl } from "$lib/stores/context-specific/apiConfigStore";
	import { playSound } from "$lib/utils/soundManager";
	import { Frown, Smile, TriangleAlert, UsersRound } from "@lucide/svelte";
	import { get } from "svelte/store";
	import CompetitionResultLeaderboard from "./CompetitionResultLeaderboard.svelte";

	let leaderboardName = $state("");
	let showRatingBox = $state(false);
	let ratingsButtonBox = $state(false);
	let ratingText = $state();

	// Daily competitions
	let isDaily = $derived($dailyCompetitions.some((c) => c.id == $competitionResultId));
	let dailyTab = $state("Today");
	let yesterdayCompetition = $derived(
		$dailyCompetitions.some((c) => !c.expired && c.id == $competitionResultId)
			? $dailyCompetitions.find((c) => c.expired)
			: null,
	);

	// Reload whenever the popup opens
	competitionResultPopup.subscribe((open) => {
		if (!open) return;
		showRatingBox = get(competitionResultRating);
		if (showRatingBox) {
			ratingsButtonBox = true;
			ratingText = "How did you like this competition?";
		}

		// Resets
		dailyTab = "Today";
		leaderboardName = "";
	});

	async function submitRating(factor) {
		ratingsButtonBox = false;
		ratingText = "Submitting rating...";

		try {
			const body = {
				id: localStorage.getItem("id"),
				compId: Number($competitionResultId),
				updateFactor: factor,
			};

			const response = await fetch($apiUrl + "/competitions/ranking", {
				method: "POST",
				headers: {
					Authorization: `Bearer ` + localStorage.getItem("bearer"),
					"Content-Type": "application/json",
				},
				body: JSON.stringify(body),
			});

			if (!response.ok) {
				let error = await response.json().error;
				if (!error) error = response.status;

				console.error("An occurred submitting the competition rating: " + error);
				ratingText = "Error: " + error;
			} else {
				ratingText = "Rating received. Thank you!";
			}
		} catch (error) {
			console.error("A network error occurred submitting the competition rating: " + error);
			ratingText = "Network error.";
		}
	}
</script>

<Popup slim={true} bind:open={$competitionResultPopup}>
	<div class="popup-title">
		<h1 id="leaderboard-header" class="text-header-left">Results for <i>{leaderboardName || "..."}</i></h1>
	</div>
	<CompetitionResultLeaderboard
		bind:leaderboardName
		competitionId={dailyTab === "Yesterday" && yesterdayCompetition ? yesterdayCompetition.id : $competitionResultId}
		showInvite={!isDaily}
	>
		{#snippet dailyTabs()}
			{#if yesterdayCompetition}
				<div class="daily-tabs">
					<Tabs tabs={["Today", "Yesterday"]} bind:selected={dailyTab} onchange={() => playSound("basic_button")}>
						{#snippet children(tab)}
							{#if tab === "Yesterday"}
								<div style:margin-left="var(--panel-margin)">
									<Chip>
										<UsersRound size={16} strokeWidth={2.5} style="margin-right: 4px;" />
										{yesterdayCompetition.playercount?.toLocaleString()}
									</Chip>
								</div>
							{/if}
						{/snippet}
					</Tabs>
				</div>
			{/if}
		{/snippet}
	</CompetitionResultLeaderboard>
	{#if showRatingBox}
		<div id="rating-box">
			<p id="rating-text">{ratingText || "Default rating text."}</p>
			{#if ratingsButtonBox}
				<div class="rating-button-box" id="rating-button-box">
					<button
						class="standard-button bright rate-button"
						id="rate-good"
						onclick={() => {
							playSound("basic_button");
							submitRating(5);
						}}
					>
						<Smile size={20} strokeWidth={2.5} style="margin-bottom: -2px;" />
					</button>
					<button
						class="standard-button bright rate-button"
						id="rate-bad"
						onclick={() => {
							playSound("basic_button");
							submitRating(-3);
						}}
					>
						<Frown size={20} strokeWidth={2.5} style="margin-bottom: -2px;" />
					</button>
					<button
						class="standard-button bright rate-button"
						id="rate-broken"
						onclick={() => {
							playSound("basic_button");
							submitRating(-10);
						}}
					>
						<TriangleAlert size={20} strokeWidth={2.5} style="margin-bottom: -2px;" />
					</button>
				</div>
			{/if}
		</div>
	{/if}
</Popup>

<style>
	.text-header-left {
		text-align: left;
	}

	.daily-tabs {
		width: fit-content;
		margin-left: var(--layout-margin);
		border-radius: var(--box-margin) var(--box-margin) 0 0;
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		padding: var(--panel-margin);
	}

	#rating-box {
		border-radius: var(--box-margin);
		box-shadow: var(--box-shadow);
		background-color: var(--box-color);
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		margin-top: var(--layout-margin);
		padding: var(--box-margin);
		gap: var(--box-margin);
		width: 100%;
	}

	#rating-box p {
		padding-inline: var(--panel-margin);
		opacity: 0.5;
	}

	.rate-button {
		padding-inline: var(--content-margin);
	}

	.rating-button-box {
		display: flex;
		gap: var(--box-margin);
		justify-content: center;
		align-items: center;
	}
</style>
