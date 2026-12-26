<script>
	import { chatArray, chatMutedPlayers, socket } from "$lib/stores/context-specific/multiplayerStore";
	import { sendChat } from "$lib/utils/chatFunctions";
	import { playSound } from "$lib/utils/soundManager";
	import RemainingGuessesDisplay from "$lib/components/RemainingGuessesDisplay.svelte";
	import { MessageSquareWarning, SendHorizonal } from "@lucide/svelte";
	import { tooltip } from "openguessr-ui";
	import { moderationPopup } from "$lib/stores/uiStore";
	import { getTeamFromClientId } from "$lib/logic/multiplayerLogic";
	import { get } from "svelte/store";
	import { showProfile } from "$lib/utils/showProfile";

	let { inPanel = true, isTeamChat = false } = $props();

	let chatMessageBoxElement = $state();
	let inputValue = $state();

	// Watch for changes to chatArray and scroll to bottom automatically
	$effect(() => {
		isTeamChat; // Re-run effect when this changes
		if ($chatArray && $chatMutedPlayers && chatMessageBoxElement)
			chatMessageBoxElement.scrollTop = chatMessageBoxElement.scrollHeight;
	});

	let displayedChatArray = $derived.by(() => {
		return ($chatArray || []).filter((chat) => {
			return (
				!$chatMutedPlayers?.includes(chat.clientId) &&
				(isTeamChat ? chat.teamIndex == getTeamFromClientId(get(socket)?.id) : chat.teamIndex == null)
			);
		});
	});
</script>

<RemainingGuessesDisplay {inPanel} />
<div class="multiplayer-chat-messages of-top of-bottom" bind:this={chatMessageBoxElement}>
	<p>
		{#if displayedChatArray.length}
			{#each displayedChatArray as chat}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<span style="overflow-wrap: break-word;"
					><span
						style:opacity={!chat.clientId ? 0.75 : 1}
						class:username-clickable={chat.userId != null}
						onclick={() => {
							if (chat.userId == null) return;
							showProfile(chat.userId);
						}}>{chat.username}:</span
					>
					<span style:opacity={0.75}>{chat.text}</span></span
				>
				<br />
			{/each}
		{:else}
			<span style="opacity: 0.25; font-style: italic; margin: auto;">No messages.</span>
		{/if}
	</p>
</div>
<div class="chat-button-area" class:chat-button-area-in-popup={!inPanel}>
	<input
		maxlength="100"
		type="text"
		id="multiplayer-message-input"
		placeholder="Your message..."
		bind:value={inputValue}
		onkeydown={(event) => {
			if (event.key == "Enter") {
				event.preventDefault();
				sendChat(inputValue, isTeamChat ? getTeamFromClientId(get(socket)?.id) : null);
				inputValue = "";
			}
		}}
	/>
	<button
		{@attach tooltip({ text: "Send message" })}
		id="multiplayer-send-button"
		class="standard-button bright"
		onclick={() => {
			playSound("basic_button");
			sendChat(inputValue, isTeamChat ? getTeamFromClientId(get(socket)?.id) : null);
			inputValue = "";
		}}
	>
		<SendHorizonal strokeWidth={2} size={22} style="margin-right: -2px; margin-top: 3px" />
	</button>
	<button
		class="standard-button bright"
		{@attach tooltip({ text: "Moderation" })}
		onclick={() => {
			playSound("basic_button");
			$moderationPopup = true;
		}}
	>
		<MessageSquareWarning strokeWidth={2} size={22} style="margin-right: -2px; margin-top: 3px;" />
	</button>
</div>

<style>
	.chat-button-area {
		display: flex;
		align-items: center;
		gap: var(--panel-margin);
		width: 100%;
	}

	.chat-button-area-in-popup {
		padding: var(--box-margin);
		border-radius: var(--box-margin);
		background-color: var(--box-color);
		box-shadow: var(--box-shadow);
		gap: var(--box-margin);
	}

	.multiplayer-chat-messages {
		width: 100%;
		line-height: 1.6;
		display: flex;
		overflow-y: scroll;
		scrollbar-width: none;
		flex-grow: 1;
		padding-inline: 3px;
		position: relative;
	}

	.multiplayer-chat-messages p {
		margin-top: auto;
		max-width: 100%;
	}

	#multiplayer-send-button {
		padding-inline: 12px;
	}

	#multiplayer-message-input {
		padding: var(--box-margin);
		height: 40px;
		flex-grow: 1;
		width: 0;
		overflow-x: auto;
		text-wrap: wrap;
	}

	.username-clickable {
		cursor: pointer;
		transition: opacity 250ms ease;
	}

	@media (hover: hover) {
		.username-clickable:hover {
			opacity: 0.5 !important;
		}
	}

	.username-clickable:active {
		opacity: 0.5 !important;
	}
</style>
