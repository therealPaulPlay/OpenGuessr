import { get, writable } from "svelte/store";
import { defaultMap } from "./officialMapsStore";

// Picked map
export const pickedMap = writable(get(defaultMap));

// Contains a start, value, and end callback
export const mapPickerFunctions = writable();