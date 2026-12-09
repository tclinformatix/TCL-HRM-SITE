/**
 * What an appraisal applies (action type) and which way the salary moves (appraisal type).
 *
 * action_type:    promotion | demotion | salary_change
 * appraisal_type: increment | decrement | no_change   (derived by the API from final_salary)
 */

export const DEFAULT_ACTION_TYPE = 'salary_change';

export const ACTION_TYPE_OPTIONS = [
    { value: 'promotion', label: 'Promotion' },
    { value: 'demotion', label: 'Demotion' },
    { value: 'salary_change', label: 'Salary Change' },
];

const ACTION_TYPE_META = {
    promotion: { label: 'Promotion', color: 'success', icon: 'solar:round-arrow-up-linear' },
    demotion: { label: 'Demotion', color: 'danger', icon: 'solar:round-arrow-down-linear' },
    salary_change: { label: 'Salary Change', color: 'primary', icon: 'solar:wallet-money-linear' },
};

const SALARY_DIRECTION_META = {
    increment: { label: 'Increment', color: 'success', sign: '+' },
    decrement: { label: 'Decrement', color: 'danger', sign: '-' },
    no_change: { label: 'No Change', color: 'secondary', sign: '' },
};

export const isDesignationAction = (actionType) => actionType === 'promotion' || actionType === 'demotion';

export const actionTypeMeta = (actionType, fallbackLabel) =>
    ACTION_TYPE_META[String(actionType || '').toLowerCase()] || {
        label: fallbackLabel || 'Salary Change',
        color: 'primary',
        icon: 'solar:wallet-money-linear',
    };

export const salaryDirectionMeta = (appraisalType, fallbackLabel) =>
    SALARY_DIRECTION_META[String(appraisalType || '').toLowerCase()] || {
        label: fallbackLabel || '—',
        color: 'secondary',
        sign: '',
    };

/** Options from the API's static utils (`action_types`), falling back to the known list. */
export const toActionTypeOptions = (actionTypes) => {
    if (actionTypes && typeof actionTypes === 'object' && Object.keys(actionTypes).length > 0) {
        return Object.entries(actionTypes).map(([value, label]) => ({ value, label: String(label || value) }));
    }
    return ACTION_TYPE_OPTIONS;
};

/** StatusBadge variant for a workflow status (applied | scheduled). */
export const workflowStatusVariant = (status) => (status === 'applied' ? 'primary' : 'secondary');
