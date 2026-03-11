export const STATUS_COLORS = { 
    DRAFT: 'secondary', 
    SUBMITTED: 'info', 
    POSTED: 'success', 
    REVERSED: 'danger', 
    ARCHIVED: 'dark',
    Approved:  'success',
    Rejected:  'danger',
    Pending:   'warning',
};


export const fmt = (v) => parseFloat(v || 0).toFixed(2);
export const toOpt = (arr, getValue, getLabel) => arr.map(i => ({ value: getValue(i), label: getLabel(i) }));

/** Flatten nested fiscal period API structure → flat array */
export const flattenPeriods = (raw = []) =>
    raw.flatMap(group => Object.values(group).flat().filter(Boolean));

/** Parse accounting_condigurations into a { coaOptions, isMultiCOA } object */
export const parseCOAConfig = (cfg) => {
    if (!cfg || cfg.coa_type === 'Single COA' || !Array.isArray(cfg.entity_types)) return null;
    return toOpt(
        cfg.entity_types,
        i => (typeof i === 'string' ? i : (i?.value ?? i?.id ?? i?.name ?? i)),
        i => (typeof i === 'string' ? i : (i?.label ?? i?.name ?? String(i?.value ?? i?.id ?? '')))
    );
};