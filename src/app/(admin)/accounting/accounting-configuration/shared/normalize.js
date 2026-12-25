/** Normalise the various backend list response shapes into a plain array. */
export const toArray = (res) =>
    Array.isArray(res) ? res : (res?.data ?? res?.results ?? []);

/**
 * Normalise MetadataBuilder choices (object `{ value: label }`, tuple list
 * `[[value, label]]`, or object list `[{ value, label }]`) into dropdown options.
 */
export const normalizeChoices = (raw, fallback = []) => {
    if (Array.isArray(raw) && raw.length > 0) {
        return raw.map((item) => {
            if (Array.isArray(item)) {
                return { value: String(item[0] ?? ''), label: String(item[1] ?? item[0] ?? '') };
            }
            if (typeof item === 'object' && item !== null) {
                return {
                    value: String(item.value ?? item.id ?? ''),
                    label: String(item.label ?? item.name ?? item.value ?? ''),
                };
            }
            return { value: String(item), label: String(item) };
        });
    }
    if (raw && typeof raw === 'object') {
        const entries = Object.entries(raw);
        if (entries.length > 0) {
            return entries.map(([value, label]) => ({ value, label: String(label) }));
        }
    }
    return fallback;
};

/**
 * Convert a MetadataBuilder paged GL account payload (`{ count, next, results }`)
 * into `UniversalSearchableDropdown` format, skipping the `id: "-1"` unconfigured sentinel.
 */
export const mapGlAccountPage = (payload) => {
    const rawList = Array.isArray(payload?.results) ? payload.results : toArray(payload);
    const list = rawList.filter((a) => String(a?.id ?? '') !== '-1');
    return {
        results: list.map((a) => ({
            value: String(a.id),
            label: `${a.code ? `${a.code} — ` : ''}${a.name || ''}`.trim(),
        })),
        next: payload?.next ?? null,
        count: typeof payload?.count === 'number' ? payload.count : undefined,
    };
};

/**
 * TanStack Query `placeholderData` guard: retain previous page rows only while
 * staying on the same company, preventing cross-company rows/actions from leaking
 * when switching to an uncached company.
 */
export const keepSameCompanyData = (companyId) => (previousData, previousQuery) =>
    String(previousQuery?.queryKey?.[1] ?? '') === String(companyId ?? '')
        ? previousData
        : undefined;