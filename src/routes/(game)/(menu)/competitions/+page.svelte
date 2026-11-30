<script>
	import { showProfile } from "$lib/utils/showProfile";
	import { playSound } from "$lib/utils/soundManager";
	import { signupPrompt } from "$lib/utils/signupPrompt";
	import { showErrorPopup, showConfirmPopup, Tabs, Collapsible, Chip } from "openguessr-ui";
	import { competitionData, dailyStreakDays } from "$lib/stores/context-specific/competitionStore";
	import { loadCompetition } from "$lib/logic/competitionLogic";
	import { isAuthenticated } from "$lib/stores/accountStore";
	import { goto, afterNavigate } from "$app/navigation";
	import { Plus, Search, Timer, UserRoundGroup, UsersRound } from "@lucide/svelte";
	import { onMount } from "svelte";
	import { apiUrl } from "$lib/stores/context-specific/apiConfigStore";
	import { restrictionNames } from "$lib/stores/context-specific/restrictionStore";
	import { openCompetitionLeaderboard } from "$lib/utils/openCompetitionLeaderboard";
	import { page } from "$app/state";
	import CompetitionStreakCalendar from "$lib/components/CompetitionStreakCalendar.svelte";
	import { getCompetitions } from "$lib/utils/getCompetitions";
	import Tray from "$lib/components/Tray.svelte";
	import { innerWidth } from "svelte/reactivity/window";
	import CompetitionResultLeaderboard from "$lib/components/CompetitionResultLeaderboard.svelte";

	const competitionsEndpoint = $apiUrl + "/competitions";

	// Format Duration of Competitions ---------------------------------------------------------------
	function formatDuration(seconds) {
		if (typeof seconds === "string") {
			seconds = parseInt(seconds, 10);
		}

		if (isNaN(seconds) || seconds < 0) return "0min";

		const days = Math.floor(seconds / 86400);
		seconds %= 86400;
		const hours = Math.floor(seconds / 3600);
		seconds %= 3600;
		const minutes = Math.floor(seconds / 60);

		let result = [];
		if (days > 0) result.push(`${days}d`);
		if (hours > 0) result.push(`${hours}h`);
		if (minutes > 0 || result.length === 0) result.push(`${minutes}min`);

		return result.join(" ");
	}

	// Enter Competition ------------------------------------------------------------------------------------------------------------------------------
	async function enterCompetition(id) {
		try {
			const response = await fetch(competitionsEndpoint + "/details/" + id, {
				method: "POST",
				headers: {
					Authorization: "Bearer " + localStorage.getItem("bearer"),
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					id: localStorage.getItem("id"),
				}),
			});

			if (response.ok) {
				try {
					const data = await response.json();

					let activeCompetitionDetails = {
						name: data.name,
						id: data.id,
						roundAmount: data.location_amount,
						roundLength: data.round_length,
						restriction: data.restriction,
						locations: data.locations.locations,
						isDaily: data.isDaily,
					};

					// Go back to main page and start competition
					competitionData.set(activeCompetitionDetails);
					loadCompetition();
					goto("/");
				} catch (error) {
					throw new Error("Error parsing competition details", { cause: error });
				}
			} else {
				let responseData;
				try {
					responseData = await response.json();
				} catch {}
				throw new Error(responseData?.error || "Unknown error");
			}
		} catch (error) {
			console.error("Error occurred trying to enter a competition:", error);
			showErrorPopup("Error entering competition", null, error.message);
		}
	}

	// Query Links - Enter and Load leaderboard --------------------------------------------------------------------------------------------------------
	afterNavigate(() => {
		const leaderboardIdFromLink = page.url.searchParams.get("leaderboard");
		const competitionIdFromLink = page.url.searchParams.get("enter");

		if (!leaderboardIdFromLink && !competitionIdFromLink) return;

		// Load leaderboard via link
		if (leaderboardIdFromLink) openCompetitionLeaderboard(leaderboardIdFromLink);

		// Enter competition via link
		if (competitionIdFromLink) {
			showConfirmPopup(
				"Enter competition?",
				"This will start the competition from your link. You can only enter this competition once.",
				() => {
					if (!$isAuthenticated) return signupPrompt(() => enterCompetition(competitionIdFromLink));
					enterCompetition(competitionIdFromLink);
				},
			);
		}

		goto(page.url.pathname, { replaceState: true }); // reset query in the address bar
	});

	// Load competitions ----------------------------------------------------------------------------------------------------------------------------
	let notExpiredIndex = 0;
	let expiredIndex = 0;
	let expiredTabsSelection = $state("All");

	// Competition "Don't show entered Competitions" Filter
	let hideEntered = $state(false);

	// Fetched Data
	let activeCompetitionsData = $state([]);
	let expiredCompetitionData = $state([]);
	let dailyCompetitionData = $state([]);

	let loadMoreActive = $state(false);
	let loadMoreExpired = $state(false);

	// Error texts
	let dailyCompetitionError = $state("Loading...");
	let activeCompetitionError = $state("Loading...");
	let expiredCompetitionsError = $state("Loading...");

	async function getCompetitionsFromServer(expired, search, daily, filterEntered) {
		try {
			// Always hide load more bar during loading process
			if (!expired) loadMoreActive = false;
			if (expired) loadMoreExpired = false;

			// Set error text to loading
			if (daily) dailyCompetitionError = "Loading...";
			if (!daily && !expired && notExpiredIndex == 0) activeCompetitionError = "Loading...";
			if (!daily && expired && expiredIndex == 0) expiredCompetitionsError = "Loading...";

			const {
				error,
				competitions,
				hasMore,
				streakDays,
				streak: streakResponse,
			} = await getCompetitions({
				expired,
				search,
				daily,
				filterEntered,
				index: expired ? expiredIndex : notExpiredIndex,
			});

			if (error) {
				if (daily) dailyCompetitionError = error;
				if (!daily && !expired) activeCompetitionError = error;
				if (!daily && expired) expiredCompetitionsError = error;
			} else {
				let noContentLoaded = true;

				// Populate arrays, set messages
				if (expired) expiredCompetitionData = [...expiredCompetitionData, ...competitions];
				if (!expired && !daily) activeCompetitionsData = [...activeCompetitionsData, ...competitions];
				if (!expired && daily) dailyCompetitionData = competitions; // Only one, so no need to concatinate arrays here
				if (!expired && daily) $dailyStreakDays = streakDays ?? [];
				if (!expired && daily) streakNumber = streakResponse ?? 0;

				if (!daily) {
					if (!expired) notExpiredIndex += competitions?.length;
					else expiredIndex += competitions?.length;
				}

				if (competitions?.length > 0) noContentLoaded = false;
				if (!daily) {
					if (expired) loadMoreExpired = hasMore;
					else loadMoreActive = hasMore;
				}

				if (search && noContentLoaded && notExpiredIndex == 0) activeCompetitionError = "Search returned no results.";
				if (!daily && !search && !expired && noContentLoaded && notExpiredIndex == 0) {
					activeCompetitionError = "No active competitions.";
				}
				if (!daily && !search && expired && noContentLoaded && expiredIndex == 0) {
					expiredCompetitionsError = "No expired competitions.";
				}
				if (daily && !expired && !search && noContentLoaded) dailyCompetitionError = "No daily competition.";
			}
		} catch (error) {
			console.error("Error occurred during competition load: ", error);
			return "The request failed.";
		}
	}

	// Initial Load
	onMount(() => {
		getCompetitionsFromServer(false, false, true); // get daily comp
		getCompetitionsFromServer(false); // get initial active comps
		getCompetitionsFromServer(true); // get initial expired comps
	});

	// Search Competitions -------------------------------------------------------------------------------------------------
	let searchQuery = $state();
	let currentSearchQuery = "";

	function startSearch() {
		expiredTabsSelection = "All";
		currentSearchQuery = searchQuery?.toLowerCase();
		activeCompetitionsData = [];
		hideEntered = false;
		notExpiredIndex = 0; // Reset index if starting new search

		getCompetitionsFromServer(false, currentSearchQuery);
	}

	// Daily competition streak -------------------------------------------
	let streakNumber = $state(0);
</script>

<svelte:head>
	<title>Competitions</title>
</svelte:head>

{#snippet showMoreButton(callback)}
	<button
		class="load-more-item standard-button bright competition-fade-in-item"
		onclick={() => {
			callback?.();
		}}
	>
		More
		<Plus strokeWidth={2.25} size={20} style="margin-bottom: -3px; margin-left: var(--content-margin);" />
	</button>
{/snippet}

<!-- Competition Item Component -->
{#snippet competitionItem(
	id,
	name,
	author,
	authorId,
	playercount,
	restriction,
	duration,
	remainingDuration,
	locationAmount,
	roundLength,
	description,
	expired,
	entered,
	daily,
)}
	{const yesterdaysDaily = $derived(expired && daily)}
	<div
		class="competition-item competition-fade-in-item"
		style:border-radius={yesterdaysDaily ? "var(--box-margin)" : ""}
		style:box-shadow={yesterdaysDaily ? "var(--box-shadow)" : ""}
		class:daily-competition-item={daily}
	>
		{#if !expired && daily}
			<img alt="Mascot with clock" src="/img/mascot_with_clock.png" class="clock-mascot" />
		{/if}
		<div>
			<h2 class="competition-item-header">{name}</h2>
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<p
				class="competition-author"
				onclick={() => {
					const id = authorId ? authorId : 2; // Display as 2 (PaulPlay) if created by System (meaning, no ID is set)
					showProfile(id);
				}}
			>
				by {author}
			</p>
		</div>
		<div class="competition-properties-box">
			<div class="property-item">
				<div class="label bright-soft">
					<p>Plays</p>
				</div>
				<div class="item-content of-left of-right">
					<p>{playercount.toLocaleString()}</p>
				</div>
			</div>
			{#if restriction !== "none"}
				<div class="property-item">
					<div class="label bright-soft">
						<p>Restriction</p>
					</div>
					<div class="item-content of-left of-right">
						<p>{$restrictionNames?.[restriction] || "Invalid"}</p>
					</div>
				</div>
			{/if}
			<div class="property-item">
				<div class="label bright-soft">
					<p>Duration</p>
				</div>
				<div class="item-content of-left of-right">
					<p style:margin-right="var(--box-margin)">
						{formatDuration(duration)}
					</p>
					{#if remainingDuration > 0}
						<Chip>{formatDuration(remainingDuration)} left</Chip>
					{/if}
				</div>
			</div>
			<div class="property-item">
				<div class="label bright-soft">
					<p>Rounds</p>
				</div>
				<div class="item-content of-left of-right">
					<p style:margin-right="var(--box-margin)">{locationAmount}</p>
					<Chip><Timer size={18} strokeWidth={2.35} style="margin-right: 3px;" />{roundLength}s</Chip>
				</div>
			</div>
		</div>
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<div
			class="desc-section competition-description"
			role="button"
			tabindex="0"
			onclick={() => {
				showConfirmPopup("About", description);
			}}
		>
			<div class="label bright-soft" role="button" tabindex="0">
				<p>About</p>
			</div>
			<p class="desc-text">
				{description}
			</p>
		</div>
		<div class="competition-button-box">
			<button
				class="standard-button competition-button bright"
				onclick={() => {
					playSound("basic_button");
					openCompetitionLeaderboard(id);
				}}
				>Results
				<img class="leaderboard-icon" src="/img/leaderboards_icon.png" alt="Leaderboards for OpenGuessr" />
			</button>
			{#if !expired}
				<button
					class="standard-button competition-button"
					class:bright={!daily}
					disabled={entered || (authorId != null && authorId == localStorage.getItem("id"))}
					onclick={() => {
						playSound("basic_button");

						const action = () => {
							showConfirmPopup("Enter competition?", "You can only enter this competition once.", () => {
								enterCompetition(id);
							});
						};

						if ($isAuthenticated) action();
						else signupPrompt(action);
					}}
					>{entered
						? "Entered"
						: authorId != null && authorId == localStorage.getItem("id")
							? "Hosted by you"
							: "Enter"}</button
				>
			{/if}
		</div>
	</div>
{/snippet}

<div class="competition-container daily-competition-container">
	<div class="header-container">
		<h2 class="header">Official</h2>
	</div>
	<div class="competition-area competition-area-daily">
		<!-- daily competitions will be inserted here -->
		{#if dailyCompetitionData?.length > 0}
			{#each dailyCompetitionData as entry}
				{#if !entry.expired}
					{@render competitionItem(
						entry.id,
						entry.name,
						entry.author,
						entry.author_id,
						entry.playercount,
						entry.restriction,
						entry.duration,
						entry.remainingDuration,
						entry.location_amount,
						entry.round_length,
						entry.description,
						entry.expired,
						entry.entered,
						true,
					)}
					<div class="daily-competition-streak-display competition-fade-in-item">
						<div class="desktop-streak-display">
							<img
								alt="daily competition streak flame"
								src="/img/daily_competition_streak_flame.png"
								class="streak-flame"
							/>
							<h2 class="streak-count">
								{streakNumber > 0 ? "Streak of " + streakNumber.toLocaleString() : "No streak"}
							</h2>
						</div>
						<CompetitionStreakCalendar streakDays={$dailyStreakDays} />
						<div class="mobile-streak-display">
							<div class="inner-mobile-streak-display">
								<p style:opacity={streakNumber <= 0 ? "0.5" : ""}>
									{streakNumber > 0 ? streakNumber.toLocaleString() : "-"}
								</p>
								<img alt="daily competition streak flame" src="/img/streak_icon.png" class="streak-flame-small" />
							</div>
						</div>
					</div>
				{:else}
					<Collapsible
						title="Yesterday's results"
						class="competition-fade-in-item daily-expired-collapsible"
						ontoggle={() => playSound("toggle_button")}
					>
						<div class="yesterday-item">
							<div class="yesterday-leaderboard-box of-top of-bottom">
								<CompetitionResultLeaderboard competitionId={entry.id} inPage={true} />
							</div>
							<div class="yesterday-player-number">
								<div style:opacity="0.5" style:display="flex">
									<UserRoundGroup strokeWidth={0.75} size={100} />
								</div>
								<p style:opacity="0.5">{entry.playercount} plays</p>
							</div>
							<div class="yesterday-player-tab">
								<p style:opacity="0.75">
									<UsersRound strokeWidth={2.25} size={20} style="margin-bottom: -2px; margin-right: 2px;" />
									{entry.playercount} plays
								</p>
							</div>
						</div>
					</Collapsible>
				{/if}
			{/each}
		{:else}
			<p class="error-text">{dailyCompetitionError}</p>
		{/if}
	</div>
</div>
<div class="competition-container">
	<div class="header-container">
		<h2 class="header">Active</h2>
	</div>
	<div class="button-toolbar">
		<button
			class="standard-button bright"
			onclick={() => {
				playSound("basic_button");
				if ($isAuthenticated) goto("/competitions/create");
				else signupPrompt(() => goto("/competitions/create"));
			}}><Plus size={20} strokeWidth={2.25} style="margin-bottom: -2px; margin-right: 2px;" /> Create</button
		>
		<Tray active={innerWidth.current <= 600}>
			<Tabs
				tabs={["All", "Not entered"]}
				class="hide-entered-comps-toggle"
				disabled={!$isAuthenticated}
				bind:selected={expiredTabsSelection}
				onchange={(_, selectionIndex) => {
					playSound("basic_button");
					activeCompetitionsData = []; // Reset loaded data
					currentSearchQuery = ""; // Reset current search query
					hideEntered = Boolean(selectionIndex); // 0 = false, 1 = true
					notExpiredIndex = 0;
					getCompetitionsFromServer(false, false, false, hideEntered);
				}}
			/>
		</Tray>
		<search style:gap="var(--panel-margin)">
			<input
				id="competition-search"
				bind:value={searchQuery}
				placeholder="Search"
				onkeydown={(event) => {
					if (event.key === "Enter") event.preventDefault();
				}}
				onkeyup={(event) => {
					if (event.key === "Enter") startSearch();
				}}
			/>
			<button
				id="start-search"
				class="standard-button bright"
				onclick={() => {
					playSound("basic_button");
					startSearch();
				}}
			>
				<Search size={20} strokeWidth={2.5} />
			</button>
		</search>
	</div>
	<div id="competition-area" class="competition-area">
		<!-- active competitions will be inserted here -->
		{#if activeCompetitionsData?.length > 0}
			{#each activeCompetitionsData as entry}
				{@render competitionItem(
					entry.id,
					entry.name,
					entry.author,
					entry.author_id,
					entry.playercount,
					entry.restriction,
					entry.duration,
					entry.remainingDuration,
					entry.location_amount,
					entry.round_length,
					entry.description,
					entry.expired,
					entry.entered,
					false,
				)}
			{/each}
		{:else}
			<p class="error-text">{activeCompetitionError}</p>
		{/if}
		{#if loadMoreActive}
			{@render showMoreButton(() => {
				playSound("basic_button");
				getCompetitionsFromServer(false, currentSearchQuery, false, hideEntered);
			})}
		{/if}
	</div>
</div>
<div class="competition-container expired-box">
	<div class="header-container">
		<h2 class="header">Recently ended</h2>
	</div>
	<div id="expired-competition-area" class="competition-area">
		<!-- expired competitions will be inserted here -->
		{#if expiredCompetitionData?.length > 0}
			{#each expiredCompetitionData as entry}
				{@render competitionItem(
					entry.id,
					entry.name,
					entry.author,
					entry.author_id,
					entry.playercount,
					entry.restriction,
					entry.duration,
					entry.remainingDuration,
					entry.location_amount,
					entry.round_length,
					entry.description,
					entry.expired,
					entry.entered,
					false,
				)}
			{/each}
		{:else}
			<p class="error-text">{expiredCompetitionsError}</p>
		{/if}
		{#if loadMoreExpired}
			{@render showMoreButton(() => {
				playSound("basic_button");
				getCompetitionsFromServer(true);
			})}
		{/if}
	</div>
</div>

<style>
	.button-toolbar {
		display: flex;
		justify-content: space-between;
		box-shadow: var(--panel-shadow);
		flex-wrap: wrap;
		gap: var(--panel-margin);
		align-items: center;
		border-radius: var(--box-margin);
		width: calc(100%);
		padding: var(--panel-margin);
		margin-bottom: var(--layout-margin);
		background-color: var(--box-color);
	}

	.clock-mascot {
		position: absolute;
		top: -82px;
		width: 140px;
		right: 40px;
		rotate: -2deg;
		pointer-events: none;
		user-select: none;
	}

	.competition-container {
		transition:
			background-color 250ms ease,
			filter 250ms ease;
		width: 100%;
		height: auto;
		margin-bottom: var(--layout-spacer);
	}

	.competition-button-box {
		margin-top: auto !important;
		padding-top: var(--layout-spacer);
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--box-margin);
	}

	#competition-area,
	#expired-competition-area {
		min-height: 200px;
		margin-bottom: var(--layout-margin);
	}

	.competition-description {
		border-radius: var(--box-margin);
		box-shadow: var(--box-shadow);
		background-color: var(--box-color);
		padding: 3px;
		padding-top: var(--panel-margin);
		font-size: 22px;
		transition: filter 250ms ease;
	}

	.competition-item {
		border-radius: var(--layout-margin);
		background-color: var(--box-color);
		box-shadow: var(--panel-shadow);
		transition:
			background-color 250ms ease,
			filter 250ms ease,
			opacity 250ms ease;
		width: 100%;
		padding: var(--layout-margin);
		display: flex;
		flex-direction: column;
		position: relative;
	}

	:global(.daily-expired-collapsible) {
		grid-column: 1 / -1;
		container-name: daily-expired;
		container-type: inline-size;
	}

	.label {
		padding: 3px;
		box-shadow: var(--box-shadow);
		padding-inline: var(--panel-margin);
		width: fit-content;
		border-radius: var(--content-margin);
		margin-inline: var(--content-margin);
	}

	.label p {
		font-size: 20px;
	}

	.item-content {
		overflow-x: auto;
		text-wrap: nowrap;
		scrollbar-width: none;
		display: flex;
		align-items: center;
		border-radius: var(--content-margin);
		padding-inline: var(--content-margin);
		height: 40px;
		min-width: 60px;
	}

	.item-content > p {
		margin-right: var(--content-margin);
	}

	.competition-item-header {
		margin-bottom: 0;
		text-overflow: ellipsis;
		overflow: hidden;
		text-wrap: nowrap;
	}

	.competition-properties-box {
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: var(--box-margin);
		flex-wrap: wrap;
		border-radius: var(--content-margin);
		gap: var(--box-margin);
	}

	.property-item {
		flex-grow: 1;
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
		padding: 3px;
		overflow: hidden;
		display: flex;
		align-items: center;
		background-color: var(--box-color);
	}

	.desc-text {
		margin: var(--content-margin);
		margin-top: var(--panel-margin);
		margin-inline: var(--panel-margin);
		overflow: hidden;
		text-wrap: nowrap;
		text-overflow: ellipsis;
	}

	.competition-author {
		margin-bottom: 30px;
		padding-left: 2px;
		cursor: pointer;
		transition: opacity 250ms ease;
		max-width: 300px;
		text-wrap: nowrap;
		text-overflow: ellipsis;
		overflow: hidden;
		user-select: none;
		opacity: 0.5;
		width: fit-content;
	}

	.competition-author:hover {
		opacity: 0.25;
	}

	.leaderboard-icon {
		width: 22px;
		height: 22px;
		vertical-align: -2px;
	}

	.competition-area {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
		gap: var(--layout-margin);
	}

	.error-text {
		width: 100%;
		text-align: center;
		opacity: 0.5;
		margin-top: var(--layout-margin);
		grid-column: 1 / -1;
	}

	.load-more-item {
		min-height: 60px;
		justify-content: center;
		align-items: center;
		border: none;
		width: 100%;
		height: 100%;
		border-radius: var(--layout-margin);
		background-color: var(--box-color);
		box-shadow: var(--panel-shadow);
	}

	#competition-search {
		transition: background-color 250ms ease;
		padding-inline: var(--box-margin);
		min-width: 0;
		max-width: 245px;
		flex: 1;
		text-overflow: ellipsis;
	}

	#start-search {
		display: flex;
		justify-content: center;
		align-items: center;
	}

	search {
		flex-grow: 1;
		flex-shrink: 1;
		min-width: 0;
		max-width: fit-content;
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	:global(.competition-fade-in-item) {
		animation: fadeIn 250ms ease-in-out;
	}

	.daily-competition-streak-display {
		border-radius: var(--layout-margin);
		background-color: var(--box-color);
		box-shadow: var(--panel-shadow);
		padding: var(--layout-margin);
		gap: var(--box-margin);
		display: flex;
		position: relative;
		overflow: hidden;
		min-height: 100%;
	}

	.desktop-streak-display {
		display: none;
		flex-direction: column;
		position: relative;
		flex-grow: 1;
	}

	.mobile-streak-display {
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
		padding: var(--box-margin);
		flex-shrink: 0;
	}

	.inner-mobile-streak-display {
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		border-radius: var(--content-margin);
		gap: var(--content-margin);
		display: flex;
		align-items: center;
		height: 100%;
		padding: var(--content-margin);
		padding-left: var(--box-margin);
	}

	.streak-flame-small {
		width: 30px;
		height: 30px;
		filter: drop-shadow(0 0 5px var(--dark-shadow-color));
	}

	.streak-flame {
		position: absolute;
		left: 50%;
		top: calc(50% - var(--box-margin));
		translate: -50% -50%;
		width: 250px;
		pointer-events: none;
		user-select: none;
	}

	.streak-count {
		flex-shrink: 0;
		margin-bottom: var(--layout-margin);
		text-align: center;
		mask-image: linear-gradient(to bottom, rgb(255, 255, 255) 50%, rgba(255, 255, 255, 0.6) 100%);
		text-wrap: nowrap;
		text-overflow: ellipsis;
		overflow: hidden;
		margin-top: auto;
		z-index: 2;
	}

	.daily-competition-container {
		container-type: inline-size;
		container-name: daily-competition;
	}

	.competition-area-daily {
		grid-template-columns: minmax(0, 1fr);
	}

	.competition-area-daily > .daily-competition-item,
	.competition-area-daily > .daily-competition-streak-display {
		min-width: 0;
	}

	@container daily-competition (min-width: 650px) {
		.competition-area-daily {
			grid-template-columns: minmax(0, 1fr) minmax(0, min(350px, 40%));
		}

		.daily-competition-streak-display {
			flex-direction: column;
		}

		.desktop-streak-display {
			display: flex;
		}

		.mobile-streak-display {
			display: none;
		}
	}

	.desc-section {
		cursor: pointer;
	}

	:global(.hide-entered-comps-toggle) {
		overflow: hidden;
		text-overflow: ellipsis;
		margin-right: auto;
	}

	@media all and (max-width: 1000px) {
		#competition-search {
			max-width: none;
		}

		search {
			max-width: none;
			flex-basis: 100px;
		}

		.clock-mascot {
			right: 0;
		}
	}

	.yesterday-item {
		display: flex;
		gap: var(--box-margin);
	}

	.yesterday-leaderboard-box {
		max-height: 330px;
		height: 330px;
		overflow-y: auto;
		scrollbar-width: none;
		flex-grow: 8;
		flex-basis: 350px;
		max-width: 100%;
	}

	.yesterday-player-number {
		display: flex;
		justify-content: center;
		align-items: center;
		flex-direction: column;
		gap: var(--layout-margin);
		flex-basis: 275px;
		max-width: 100%;
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
		padding: var(--layout-margin);
		padding-block: calc(var(--box-margin) + var(--layout-margin));
		flex-grow: 1;
		color: white;
	}

	.yesterday-player-tab {
		display: none;
		border-radius: var(--box-margin);
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
		align-self: flex-start;
		margin-left: var(--layout-margin);
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		padding: var(--panel-margin);
		padding-top: var(--content-margin);
		padding-bottom: var(--content-margin);
		text-wrap: nowrap;
	}

	@container daily-expired (max-width: 650px) {
		.yesterday-item {
			flex-direction: column-reverse;
			gap: 0;
		}

		.yesterday-player-number {
			display: none;
		}

		.yesterday-player-tab {
			display: flex;
		}
	}
</style>
