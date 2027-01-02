<script>
	import { selectedTournament, tournamentMatchResultsIndex } from "$lib/stores/context-specific/tournamentStore";
	import { tournamentInfoPopup, tournamentMatchResultsPopup } from "$lib/stores/uiStore";
	import { BadgeCheck, BadgeExclamationPoint, BadgeQuestionMark, CalendarPlus, Info, Medal } from "@lucide/svelte";
	import { Popup, TitleSeparator, showErrorPopup, InfoBanner } from "openguessr-ui";
	import { showProfile } from "$lib/utils/showProfile";
	import { playSound } from "$lib/utils/soundManager";
	import { slide } from "svelte/transition";
	import { idToMapName } from "$lib/utils/idToMapName";
	import { joinFromAnywhere } from "$lib/logic/multiplayerLogic";
	import { get } from "svelte/store";
	import { apiUrl } from "$lib/stores/context-specific/apiConfigStore";
	import { fetchTournaments } from "$lib/utils/fetchTournaments";
	import { accountCreatedAt, elo, isAuthenticated } from "$lib/stores/accountStore";
	import { signupPrompt } from "$lib/utils/signupPrompt";

	let readableDate = $derived.by(() => {
		const date = new Date($selectedTournament?.date).toLocaleString("en-US", {
			month: "long",
			day: "numeric",
			hour: "numeric",
			minute: "2-digit",
		});
		return date;
	});

	async function enterTournament(tournamentId) {
		try {
			const response = await fetch(`${get(apiUrl)}/tournaments/enter/${tournamentId}`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("bearer")}`,
				},
				body: JSON.stringify({
					id: localStorage.getItem("id"),
				}),
			});

			// Check if the response is successful
			if (response.ok) {
				const data = await response.json();
				return data.roomId;
			} else {
				let responseError = response.status;
				try {
					const data = await response.json();
					if (data.error) responseError = data.error;
				} catch {}
				throw new Error(responseError);
			}
		} catch (error) {
			console.error("Failed to enter tournament:", error);
			showErrorPopup(
				"Failed to enter tournament",
				"An error occurred attempting to enter the tournament.",
				error.message,
			);
		}
	}

	async function trackCalendarSave(tournamentId) {
		try {
			const response = await fetch(`${get(apiUrl)}/tournaments/calendar-save/${tournamentId}`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("bearer")}`,
				},
				body: JSON.stringify({
					id: localStorage.getItem("id"),
				}),
			});

			// Check if the response is successful
			if (!response.ok) throw new Error(response.status);
			return true;
		} catch (error) {
			console.error("Failed to track calendar save:", error);
			showErrorPopup(
				"Failed to track calendar save",
				"An error occurred attempting to track the calendar save.",
				error.message,
			);
			return false;
		}
	}
</script>

<Popup bind:open={$tournamentInfoPopup} slim={true}>
	{const eloMinimum = 1100}
	<!-- TODO: Creator of tournament should always be eligible -->
	{const meetsElo = $derived($elo >= eloMinimum)}
	{const meetsAge = $derived($accountCreatedAt - new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) <= 0)}
	{const isEligible = $derived(meetsElo && meetsAge)}
	<div class="popup-title tournament-title">
		<h1>{$selectedTournament?.name || "Default title"}</h1>
		<h3 class="author">by {$selectedTournament?.author || "Default"}</h3>
	</div>
	<div class="info-area">
		<div class="info-field">
			<p class="info-title">Start date</p>
			<p>{readableDate}</p>
		</div>
		<div class="info-field">
			<p class="info-title">Cal. saves</p>
			<p>{$selectedTournament?.saves?.toLocaleString()}</p>
		</div>
		<div class="info-field">
			<p class="info-title">Prize</p>
			<p>
				{$selectedTournament?.prize?.toLocaleString()}
				<img class="token-icon-white" alt="token" src="/img/token_icon_white.png" />
			</p>
		</div>
		<div class="info-field">
			<p class="info-title">Map</p>
			<p>{idToMapName($selectedTournament?.map)}</p>
		</div>
		<div
			class="info-field"
			class:info-field-pulse={$selectedTournament?.status == "ongoing" || $selectedTournament?.status == "starting"}
		>
			<p class="info-title">Status</p>
			<p>{$selectedTournament?.status?.slice(0, 1)?.toUpperCase() + $selectedTournament?.status?.slice(1)}</p>
		</div>
	</div>
	<TitleSeparator text="Matches" class="tournament-divider-margin" />
	{#if $selectedTournament?.matches?.length}
		<div class="match-box">
			<div class="match-box-scroll of-top of-bottom of-length-2">
				{#each $selectedTournament?.matches, index}
					<div class="match-entry" transition:slide={{ axis: "y" }}>
						<p>Match {index + 1}</p>
						<button
							class="standard-button dark"
							onclick={() => {
								$tournamentMatchResultsIndex = index;
								playSound("basic_button");
								$tournamentMatchResultsPopup = true;
							}}
						>
							<Info size={22} strokeWidth={2} style="margin-bottom: -2.5px;" />
						</button>
					</div>
				{/each}
			</div>
		</div>
	{:else if $selectedTournament?.status !== "finished"}
		<InfoBanner
			text="Tournaments consist of multiple matches, with the top half of players advancing each round until a grand finale determines the winner."
		/>
	{:else}
		<InfoBanner text="No recorded matches." />
	{/if}
	{#if $selectedTournament?.winner?.name}
		<div transition:slide={{ axis: "y" }} style:width="100%">
			<TitleSeparator text="Final result" class="tournament-divider-margin" />
			<div class="winner-box">
				<Medal class="big-medal" size={120} strokeWidth={1.25} />
				<p class="winner-description">And the winner is...</p>
				<button
					class="opacity-hover"
					onclick={() => {
						showProfile($selectedTournament?.winner?.id);
					}}
				>
					{$selectedTournament?.winner?.name}
				</button>
			</div>
		</div>
	{/if}
	{#if $selectedTournament?.status == "starting" || $selectedTournament?.status == "upcoming"}
		<TitleSeparator text="Account requirements" class="tournament-divider-margin" />
		<div class="eligibility-box">
			<div>
				<p>{!$isAuthenticated ? "Not signed in" : isEligible ? "Eligible to enter" : "Not eligible to enter"}</p>
				{#if $isAuthenticated}
					{#if !isEligible}
						<p style:opacity="0.5">
							{meetsAge
								? `You need at least ${eloMinimum.toLocaleString()} Elo to enter.`
								: meetsElo
									? "You need an account older than one week to enter."
									: `You need at least ${eloMinimum.toLocaleString()} Elo and an account older than one week.`}
						</p>
					{:else}
						<p style:opacity="0.5">Your account meets all requirements.</p>
					{/if}
				{:else}
					<p style:opacity="0.5">Sign in to check if you're eligible to enter.</p>
				{/if}
			</div>
			{#if !isEligible && $isAuthenticated}
				<BadgeExclamationPoint class="eligibility-icon" size="50" strokeWidth="1.5" />
			{:else if $isAuthenticated}
				<BadgeCheck class="eligibility-icon" size="50" strokeWidth="1.5" />
			{:else}
				<BadgeQuestionMark class="eligibility-icon" size="50" strokeWidth="1.5" />
			{/if}
		</div>
	{/if}
	{#if $selectedTournament?.status == "starting"}
		<button
			class="standard-button popup-bottom-button large"
			disabled={$isAuthenticated && !isEligible}
			onclick={async () => {
				playSound("basic_button");
				const action = async () => {
					const code = await enterTournament($selectedTournament?.id);
					if (code) {
						$tournamentInfoPopup = false;
						joinFromAnywhere(code);
					}
				};
				if (!$isAuthenticated) return signupPrompt(action);
				action();
			}}
		>
			Enter
		</button>
	{:else if $selectedTournament?.status == "upcoming"}
		<button
			class="standard-button popup-bottom-button large bright"
			disabled={$selectedTournament?.saved || !isEligible || !$isAuthenticated}
			onclick={async () => {
				playSound("basic_button");

				const action = async () => {
					const success = await trackCalendarSave($selectedTournament?.id);
					if (success) await fetchTournaments();

					const date = new Date($selectedTournament?.date);
					const startTime = date
						.toISOString()
						.replace(/[-:]/g, "")
						.replace(/\.\d{3}/, "");
					const endTime = new Date(date.getTime() + 60 * 60 * 1000)
						.toISOString()
						.replace(/[-:]/g, "")
						.replace(/\.\d{3}/, ""); // +1 hour

					const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent($selectedTournament?.name + " (OpenGuessr)")}&dates=${startTime}/${endTime}&details=${encodeURIComponent("Tournament")}`;

					window.open(calendarUrl, "_blank");
				};

				if (!$isAuthenticated) return signupPrompt(action);
				else action();
			}}
		>
			<CalendarPlus style="margin-bottom: -3px; margin-right: 3px;" />
			{$selectedTournament?.saved ? "Added" : "Add"} to calendar
		</button>
	{/if}
</Popup>

<style>
	.info-area {
		display: flex;
		gap: var(--box-margin);
		flex-wrap: wrap;
		max-width: 100%;
	}

	.tournament-title {
		margin-bottom: calc(var(--layout-margin) + var(--box-margin));
	}

	.token-icon-white {
		width: 22px;
		height: 22px;
		user-select: none;
		pointer-events: none;
		margin-bottom: -3px;
		margin-left: 2px;
	}

	:global(.big-medal) {
		position: absolute;
		top: -40%;
		right: 35%;
		z-index: -1;
		opacity: 0.05;
	}

	.eligibility-box {
		overflow: hidden;
		padding: var(--box-margin);
		border-radius: var(--box-margin);
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		display: flex;
		gap: var(--layout-margin);
		justify-content: space-between;
		align-items: center;
	}

	:global(.eligibility-icon) {
		opacity: 0.5;
		padding-inline: var(--content-margin);
		flex-shrink: 0;
	}

	.opacity-hover {
		transition: opacity 250ms ease;
		font-size: 25px;
		text-overflow: ellipsis;
		max-width: 80%;
		text-wrap: nowrap;
		overflow: hidden;
	}

	@media (hover: hover) {
		.opacity-hover:hover {
			opacity: 0.5;
		}
	}

	.opacity-hover:active {
		opacity: 0.5;
	}

	.match-entry {
		width: 100%;
		border-radius: var(--content-margin);
		box-shadow: var(--box-shadow);
		padding: var(--box-margin);
		background-color: var(--box-color);
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		align-items: center;
	}

	.match-entry p {
		margin-left: var(--content-margin);
	}

	.winner-description {
		opacity: 0.5;
	}

	:global(.tournament-divider-margin) {
		margin-top: 25px !important;
	}

	.match-box {
		background-color: var(--box-color);
		border-radius: var(--box-margin);
		box-shadow: var(--box-shadow);
		margin-top: var(--layout-margin);
		padding: var(--box-margin);
		width: 100%;
	}

	.match-box-scroll {
		display: flex;
		flex-direction: column;
		gap: var(--box-margin);
		overflow-y: auto;
		max-height: 180px;
		scrollbar-width: none;
		border-radius: var(--content-margin);
	}

	.winner-box {
		background-color: var(--box-color);
		border-radius: var(--box-margin);
		box-shadow: var(--box-shadow);
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: var(--layout-margin);
		padding: var(--box-margin);
		gap: var(--content-margin);
		padding-bottom: var(--layout-margin);
		position: relative;
		overflow: hidden;
	}

	.info-field {
		display: flex;
		border-radius: var(--box-margin);
		box-shadow: var(--box-shadow);
		background-color: var(--box-color);
		flex-direction: column;
		padding: var(--box-margin);
		text-wrap: nowrap;
		max-width: 100%;
		flex-grow: 1;
	}

	.info-field-pulse {
		animation: info-fade 2s infinite;
	}

	@keyframes info-fade {
		0% {
			background-color: var(--box-color);
		}
		50% {
			background-color: var(--line-color);
		}
	}

	.info-field p {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.info-title {
		opacity: 0.5;
		font-size: 20px;
	}

	.author {
		opacity: 0.5;
		cursor: pointer;
		transition: opacity 250ms ease;
		max-width: fit-content;
	}

	.author:hover {
		opacity: 0.25;
	}
</style>
