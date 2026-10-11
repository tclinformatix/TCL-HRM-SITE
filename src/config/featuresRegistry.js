/**
 * Master Features Registry
 * Single source of truth for all module permissions, routes, titles, and search metadata.
 */

export const FEATURE_KEYS = {
  // ─── Offboarding Group ──────────────────────────────────────────────────────
  EMPLOYEE_RESIGNATION_MANAGEMENT: 'employee-resignation-management',
  EMPLOYEE_RESIGNATION_REQUEST: 'employee-resignation-request',
  EMPLOYEE_TERMINATION_MANAGEMENT: 'employee-termination-management',
  RESIGNATION_POLICY: 'company-resignation-policy-settings',
  TERMINATION_POLICY: 'company-termination-policy-settings',

  // ─── Salary Appraisal Group ─────────────────────────────────────────────────
  EMPLOYEE_SALARY_INCREMENT_MANAGEMENT: 'employee-salary-increment-management',
  HR_SALARY_APPRAISAL: 'hr-salary-appraisal',

  // ─── Salary Group ───────────────────────────────────────────────────────────
  SALARY_GRADE: 'salary-grade',
  SALARY_ALLOWANCE_TYPE: 'salary-allowance-type',
  SALARY_DEDUCTION_TYPE: 'salary-deduction-type',
};

export const FEATURES = FEATURE_KEYS;

export const FEATURES_REGISTRY = {
  // ─── Offboarding Group ──────────────────────────────────────────────────────
  [FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT,
    label: 'Employee Resignation Management',
    url: '/offboarding/employee-resignation-management',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:user-cross-broken',
    isHrm: true,
    keywords: ['resignation', 'offboarding', 'exit', 'quit', 'notice period'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST]: {
    key: FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST,
    label: 'My Resignation Requests',
    url: '/offboarding/my-resignation-requests',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:user-cross-broken',
    isHrm: true,
    keywords: ['my resignation', 'resignation request', 'quit', 'notice period', 'offboarding'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT,
    label: 'Employee Termination Management',
    url: '/offboarding/employee-termination-management',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:user-block-broken',
    isHrm: true,
    keywords: ['termination', 'fire', 'dismiss', 'layoff', 'severance'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.RESIGNATION_POLICY]: {
    key: FEATURE_KEYS.RESIGNATION_POLICY,
    label: 'Resignation Policy',
    url: '/offboarding/resignation-policy',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:document-text-broken',
    keywords: ['policy', 'notice rules', 'resignation guidelines'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.TERMINATION_POLICY]: {
    key: FEATURE_KEYS.TERMINATION_POLICY,
    label: 'Termination Policy',
    url: '/offboarding/termination-policy',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:document-text-broken',
    keywords: ['policy', 'severance rules', 'termination guidelines'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── Salary Appraisal Group ─────────────────────────────────────────────────
  [FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT,
    label: 'Employee Salary Increment Management',
    url: '/salary-appraisal/employee-salary-increment-management',
    category: 'Salary Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:dollar-minimalistic-broken',
    keywords: ['increment', 'appraisal', 'salary hike', 'raise'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.HR_SALARY_APPRAISAL]: {
    key: FEATURE_KEYS.HR_SALARY_APPRAISAL,
    label: 'HR Salary Appraisal',
    url: '/salary-appraisal/hr-salary-appraisal',
    category: 'Salary Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:chart-square-broken',
    keywords: ['appraisal review', 'evaluation', 'rating'],
    actions: ['view', 'create', 'update', 'submit', 'audit-view'],
  },

  // ─── Salary Group ───────────────────────────────────────────────────────────
  [FEATURE_KEYS.SALARY_GRADE]: {
    key: FEATURE_KEYS.SALARY_GRADE,
    label: 'Salary Grades',
    url: '/salary/salary-grades',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:card-broken',
    keywords: ['salary grade', 'pay grade', 'pay scale', 'min salary', 'max salary', 'salary'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SALARY_ALLOWANCE_TYPE]: {
    key: FEATURE_KEYS.SALARY_ALLOWANCE_TYPE,
    label: 'Salary Allowance Types',
    url: '/salary/salary-allowance-type',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:wallet-money-broken',
    keywords: ['allowance', 'benefit', 'salary allowance', 'fixed amount', 'percentage'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SALARY_DEDUCTION_TYPE]: {
    key: FEATURE_KEYS.SALARY_DEDUCTION_TYPE,
    label: 'Salary Deduction Types',
    url: '/salary/salary-deduction-type',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:card-recive-broken',
    keywords: ['deduction', 'tax', 'statutory', 'insurance', 'loan', 'salary deduction'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
};

/**
 * Retrieve metadata for a feature.
 * @param {string} featureKey
 * @returns {object|null}
 */
export function getFeature(featureKey) {
  return FEATURES_REGISTRY[featureKey] || null;
}

/**
 * Get required actions for a feature, falling back to a default set if unregistered.
 * @param {string} featureKey
 * @param {string[]} [defaultActions]
 * @returns {string[]}
 */
export function getFeatureActions(featureKey, defaultActions = ['view', 'create', 'update', 'delete']) {
  return FEATURES_REGISTRY[featureKey]?.actions || defaultActions;
}

/**
 * Helper to construct a standardized, DRY module config descriptor
 * inheriting metadata directly from the central FEATURES_REGISTRY.
 *
 * @param {string|object} featureKeyOrObject - FEATURE_KEYS constant or feature object
 * @param {object} [overrides={}] - Module-specific overrides (modelName, apiBasePath, filterKeys, etc.)
 * @returns {object}
 */
export function defineModuleConfig(featureKeyOrObject, overrides = {}) {
  const featureKey = typeof featureKeyOrObject === 'string'
    ? featureKeyOrObject
    : featureKeyOrObject?.key;

  const feature = getFeature(featureKey) || (typeof featureKeyOrObject === 'object' ? featureKeyOrObject : {});

  if (!featureKey) {
    throw new Error('[defineModuleConfig] Invalid feature key provided.');
  }

  return {
    featureName: featureKey,
    title: overrides.title || feature.label || featureKey,
    subName: overrides.subName || feature.category || '',
    basePath: overrides.basePath || feature.url || `/${featureKey}`,
    actions: overrides.actions || feature.actions || ['view', 'create', 'update', 'delete'],
    queryKey: overrides.queryKey || feature.queryKey || featureKey,
    isHrm: overrides.isHrm ?? feature.isHrm ?? false,
    ...overrides,
  };
}

export default FEATURES_REGISTRY;
