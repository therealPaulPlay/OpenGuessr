<script>
	import { joinFromAnywhere } from "$lib/logic/multiplayerLogic";
	import { rejoinRoomCode } from "$lib/stores/context-specific/multiplayerStore";
	import { rejoinPopup } from "$lib/stores/uiStore";
	import { canRejoin } from "$lib/utils/rejoinMultiplayer";
	import { playSound } from "$lib/utils/soundManager";
	import { Popup, showConfirmPopup, showErrorPopup } from "openguessr-ui";
</script>

<Popup verySlim={true} bind:open={$rejoinPopup}>
	<div class="popup-title">
		<h1>Disconnected</h1>
	</div>

	<p>
		You were disconnected from multiplayer. Please re-establish an internet connection, then click <i>Rejoin</i> to reconnect
		to the room.
	</p>

	{let checkingJoin = $state(false)}
	<button
		class="standard-button popup-bottom-button large"
		disabled={checkingJoin}
		onclick={async () => {
			playSound("basic_button");
			if ($rejoinRoomCode) {
				// Check if the room can be rejoined
				checkingJoin = true;
				const canRejoinResult = await canRejoin($rejoinRoomCode);
				checkingJoin = false;
				if (canRejoinResult.rejoinable) joinFromAnywhere($rejoinRoomCode, () => ($rejoinPopup = false));
				else if (!canRejoinResult.error) {
					$rejoinPopup = false;
					showConfirmPopup("Cannot rejoin", "This room no longer exists or doesn't allow rejoining.");
				}
			} else
				showErrorPopup(
					"No rejoin room code",
					"The rejoin popup was shown without a valid rejoin room code. This should not happen.",
				);
		}}
	>
		Rejoin
	</button>
</Popup>
