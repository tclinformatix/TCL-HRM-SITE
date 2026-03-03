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