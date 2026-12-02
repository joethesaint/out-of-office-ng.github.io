// Set to true when something needs a below-the-fold section in the DOM right
// now (a hero button that scrolls to the archive, a #hash link, a return from
// checkout). Every LazySection then mounts.
import { writable } from 'svelte/store';
export const forceMountBelow = writable(false);
