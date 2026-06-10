/** Normalise the various backend list response shapes into a plain array. */
export const toArray = (res) =>
    Array.isArray(res) ? res : (res?.data ?? res?.results ?? []);