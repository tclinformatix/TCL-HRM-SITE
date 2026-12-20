/** Normalise the various backend list response shapes into a plain array. */
export const toArray = (res) =>
    Array.isArray(res) ? res : (res?.data ?? res?.results ?? []);

/**
 * TanStack Query `placeholderData` guard: retain previous page rows only while
 * staying on the same company, preventing cross-company rows/actions from leaking
 * when switching to an uncached company.
 */
export const keepSameCompanyData = (companyId) => (previousData, previousQuery) =>
    String(previousQuery?.queryKey?.[1] ?? '') === String(companyId ?? '')
        ? previousData
        : undefined;