<script>
	import {
		selectedTournamentId,
		tournamentData,
	} from "$lib/stores/context-specific/tournamentStore";
	import { tournamentCreationPopup, tournamentInfoPopup } from "$lib/stores/uiStore";
	import { playSound } from "$lib/utils/soundManager";
	import { tooltip, Chip, Collapsible, TitleSeparator } from "openguessr-ui";
	import { fetchTournaments } from "$lib/utils/fetchTournaments";
	import { CalendarCheck2, Clock, Info, Medal, Ticket } from "@lucide/svelte";
	import { onMount } from "svelte";
	import { blur } from "svelte/transition";

	let errorText = $state(null);
	let showAll = $state(false);

	onMount(async () => {
		errorText = "Loading...";
		const error = await fetchTournaments();
		if (error) errorText = "Error: " + error;
		else errorText = null; // No error, just no results
	});

	let nextTournament = $derived(
		$tournamentData
			? $tournamentData.filter((t) => t.status === "upcoming").sort((a, b) => new Date(a.date) - new Date(b.date))[0]
			: null,
	);
	let activeTournaments = $derived(
		$tournamentData ? $tournamentData.filter((t) => t.status !== "finished" && t.status !== "upcoming") : [],
	);
</script>

{#snippet tournamentItem(tournament)}
	{const readableDate = $derived(
		new Date(tournament.date).toLocaleString("en-US", {
			month: "short",
			day: "numeric",
			hour: "numeric",
			minute: "2-digit",
		}),
	)}

	<div class="tournament-box">
		<div style:flex-grow="1">
			<h3 class="tournament-name-title">
				{tournament.name}
				{#if tournament.status == "ongoing"}
					<Chip text="Ongoing" red={true} italic={true} mutedOpacity={false} class="status-chip" />
				{:else if tournament.status == "starting"}
					<Chip text="Enter now" red={true} italic={true} mutedOpacity={false} class="status-chip" />
				{/if}
			</h3>
		</div>
		<div class="tournament-box-content">
			<div class="tournament-details of-left of-right">
				<div class="tournament-field">
					<Clock style="margin-top: 1px; opacity: 0.75; flex-shrink: 0;" strokeWidth={1.75} />
					<p>{readableDate}</p>
				</div>
				<div class="tournament-field">
					<CalendarCheck2 style="opacity: 0.75; flex-shrink: 0;" strokeWidth={1.75} />
					<p>{tournament.saves?.toLocaleString()}</p>
				</div>
				<div class="tournament-field">
					<Medal style="margin-top: 1px; opacity: 0.75; flex-shrink: 0;" strokeWidth={1.5} />
					<p>{tournament.prize}</p>
				</div>
			</div>
			<button
				class="tournament-field-button standard-button {tournament.status == 'starting'
					? ''
					: tournament.status == 'upcoming'
						? 'bright'
						: 'dark'}"
				{@attach tooltip({ text: "Details" })}
				onclick={() => {
					playSound("basic_button");
					$selectedTournamentId = tournament.id;
					$tournamentInfoPopup = true;
				}}
			>
				{#if tournament.status == "starting" || tournament.status == "upcoming"}
					<Ticket strokeWidth={1.75} style="margin-bottom: -4px;" />
				{:else}
					<Info strokeWidth={1.75} style="margin-bottom: -3px;" />
				{/if}
			</button>
		</div>
	</div>
{/snippet}

<div class="tournaments-container" class:container-min-height={!$tournamentData?.length}>
	{const currentTournaments = $derived([...(nextTournament ? [nextTournament] : []), ...activeTournaments])}
	{#if currentTournaments.length}
		<div transition:blur class="inner-tournaments-container">
			{#each currentTournaments as tournament}
				{@render tournamentItem(tournament)}
			{/each}
		</div>
	{:else}
		<p class="no-tournaments-text">{errorText ? errorText : "No current tournaments."}</p>
	{/if}
</div>

<Collapsible
	title="All tournaments"
	bind:isOpen={showAll}
	ontoggle={() => playSound("toggle_button")}
	class="all-tournaments"
>
	<div class="tournament-scroll-container of-top of-bottom">
		<TitleSeparator text="Up next" noMargin={true} class="tournament-title-separator" />
		{const upNextTournaments = $derived(
			$tournamentData
				?.filter((i) => i.status === "upcoming" && i.id !== nextTournament?.id)
				?.sort((a, b) => new Date(a.date) - new Date(b.date)),
		)}
		{#if upNextTournaments?.length}
			{#each upNextTournaments as tournament (tournament.id)}
				{@render tournamentItem(tournament)}
			{/each}
		{:else}
			<div class="error-text-in-container">
				<p class="error-text-in-collapsible">
					{#if errorText}
						{errorText}
					{:else}
						<!-- svelte-ignore a11y_click_events_have_key_events -->
						No upcoming tournaments.
						<span
							role="link"
							tabindex="0"
							class="create-span"
							onclick={() => {
								$tournamentCreationPopup = true;
							}}>Create one?</span
						>
					{/if}
				</p>
			</div>
		{/if}
		<TitleSeparator text="Recently finished" noMargin={true} class="tournament-title-separator" />
		{const finishedTournaments = $tournamentData
			?.filter((i) => i.status === "finished")
			?.sort((a, b) => new Date(b.date) - new Date(a.date))}
		{#if finishedTournaments?.length}
			{#each finishedTournaments as tournament (tournament.id)}
				{@render tournamentItem(tournament)}
			{/each}
		{:else}
			<div class="error-text-in-container">
				<p class="error-text-in-collapsible">
					{errorText ? errorText : "No finished tournaments."}
				</p>
			</div>
		{/if}
	</div>
</Collapsible>

<style>
	.tournaments-container {
		position: relative;
		width: 100%;
		border-radius: var(--layout-margin);
		background-color: var(--box-color);
		margin-bottom: var(--layout-margin);
		box-shadow: var(--panel-shadow);
		padding: var(--box-margin);
	}

	.tournament-scroll-container {
		max-height: 185px;
		overflow-y: auto;
		gap: var(--box-margin);
		display: flex;
		justify-content: safe center;
		align-items: safe center;
		flex-direction: column;
		scrollbar-width: none;
		width: 100%;
		border-bottom-left-radius: var(--content-margin);
		border-bottom-right-radius: var(--content-margin);
	}

	.inner-tournaments-container {
		display: flex;
		flex-direction: column;
		gap: var(--box-margin);
		width: 100%;
	}

	.container-min-height {
		min-height: 83px;
	}

	.tournament-name-title {
		margin-right: auto;
		padding-inline: var(--content-margin);
		text-overflow: ellipsis;
		overflow: hidden;
		text-wrap: nowrap;
	}

	.tournament-box {
		padding: var(--box-margin);
		display: flex;
		justify-content: space-between;
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		border-radius: var(--box-margin);
		gap: var(--box-margin);
		align-items: center;
		flex-wrap: wrap;
		width: 100%;
	}

	.tournament-details {
		display: flex;
		justify-content: space-between;
		align-items: center;
		overflow-x: auto;
		gap: var(--box-margin);
		scrollbar-width: none;
	}

	.tournament-box-content {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--box-margin);
		max-width: 100%;
	}

	:global(.status-chip) {
		margin-left: var(--panel-margin);
	}

	:global(.all-tournaments) {
		margin-bottom: var(--layout-margin);
	}

	.tournament-field {
		border-radius: var(--content-margin);
		box-shadow: var(--box-shadow);
		background-color: var(--box-color);
		padding: var(--panel-margin);
		display: flex;
		color: white;
		gap: var(--panel-margin);
		padding-inline: var(--box-margin);
		text-wrap: nowrap;
		max-width: 100%;
	}

	.tournament-field p {
		text-overflow: ellipsis;
		overflow: hidden;
		opacity: 0.75;
	}

	.tournament-field-button {
		height: 43px;
		margin-left: auto;
	}

	.no-tournaments-text {
		opacity: 0.5;
		text-align: center;
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
	}

	.error-text-in-collapsible {
		opacity: 0.5;
		text-align: center;
		padding-block: var(--box-margin);
	}

	.error-text-in-container {
		background-color: var(--box-color);
		border-radius: var(--box-margin);
		width: 100%;
		padding: var(--box-margin);
		box-shadow: var(--box-shadow);
	}

	:global(.tournament-title-separator) {
		margin-bottom: var(--content-margin) !important;
	}

	.create-span {
		transition: opacity 250ms ease;
		cursor: pointer;
	}

	.create-span:hover {
		opacity: 0.5;
	}

	@media (max-width: 1200px) {
		.tournament-field {
			flex-grow: 1;
		}
	}
</style>
