import { browser } from "$app/environment";
import { joinFromAnywhere } from "$lib/logic/multiplayerLogic";
import { isAuthenticated } from "$lib/stores/accountStore";
import { apiUrl } from "$lib/stores/context-specific/apiConfigStore";
import { rejoinRoomCode, roomCode } from "$lib/stores/context-specific/multiplayerStore";
import { rejoinPopup } from "$lib/stores/uiStore";
import { get } from "svelte/store";
import { showErrorPopup } from "openguessr-ui";

let initialCall = true; // Triggers once on pageload, we only care about when it changes
roomCode.subscribe((value) => {
    if (!browser) return;
    if (initialCall) return initialCall = false;
    if (value && get(isAuthenticated)) localStorage.setItem("rejoinRoom", value); // Persist active room
    else localStorage.removeItem("rejoinRoom");
});

export async function checkRejoin(interactive = true) {
    const code = localStorage.getItem("rejoinRoom");
    if (!code) return;

    // Clear the active room so that on further reloads it does not prompt the user again
    localStorage.removeItem("rejoinRoom");

    // Interactive shows after a disconnect (where the connection can still be down), non-interactive after a page reload
    if (interactive) {
        rejoinRoomCode.set(code);
        rejoinPopup.set(true);
    } else {
        if (await canRejoin(code).then((data) => data.rejoinable)) joinFromAnywhere(code);
    }
}

// Ask the server whether this player can rejoin this room
export async function canRejoin(code) {
    try {
        const response = await fetch(get(apiUrl) + "/matchmaking/can-rejoin", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + localStorage.getItem("bearer")
            },
            body: JSON.stringify({
                code,
                id: localStorage.getItem("id")
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            throw new Error(errorData?.error || response.status);
        }

        const data = await response.json();
        return { rejoinable: data.rejoinable, error: false };
    } catch (error) {
        console.error("Failed to check if room is rejoinable:", error);
        showErrorPopup("Error checking rejoin", "An error occurred checking whether the room can be rejoined.", error.message);
        return { rejoinable: false, error: true };
    }
}