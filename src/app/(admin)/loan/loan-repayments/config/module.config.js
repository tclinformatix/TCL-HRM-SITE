import { DETAILS_ACTIONS, FEATURE_KEYS, defineModuleConfig } from '@/core';

const { EDIT, SUBMIT, DELETE, CANCEL, HISTORY } = DETAILS_ACTIONS;

/** Everything about loan repayment: what was collected, and settling a loan outside payroll. */
export const LOAN_REPAYMENTS_CONFIG = defineModuleConfig(FEATURE_KEYS.LOAN_REPAYMENT, {
  queryKey: 'loan-repayments',
  modelName: 'Loan Repayment',
  apiBasePath: '/api/service_payroll/loan-repayments',
  guideId: 'loan-repayments',
});

const SUBMIT_ACTION = {
  key: SUBMIT,
  label: 'Submit for Approval',
  visibleWhen: (record) => Boolean(record?.can_edit),
  confirm: {
    title: 'Submit Loan Settlement',
    message:
      'Send this settlement to its approvers? It can no longer be edited afterwards. ' +
      'Payroll keeps deducting the installment until a payment is received.',
    confirmLabel: 'Submit',
    variant: 'success',
    icon: 'solar:check-circle-broken',
  },
};

const EDIT_ACTION = {
  key: EDIT,
  label: 'Edit Settlement',
  visibleWhen: (record) => Boolean(record?.can_edit),
};

const DELETE_ACTION = {
  key: DELETE,
  label: 'Delete Settlement',
  visibleWhen: (record) => Boolean(record?.can_edit),
  confirm: {
    title: 'Delete Loan Settlement',
    message: 'Delete this draft and its attached files? This cannot be undone.',
    confirmLabel: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
  },
};

/** One settlement, opened by HR or Finance. */
export const LOAN_SETTLEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.LOAN_REPAYMENT, {
  queryKey: 'loan-settlements',
  modelName: 'Loan Settlement',
  apiBasePath: '/api/service_payroll/loan-settlements',
  isHrm: true,
  detailsActions: [
    SUBMIT_ACTION,
    EDIT_ACTION,
    {
      key: CANCEL,
      // Whoever may change a settlement may withdraw it; there is no separate grant.
      permission: 'update',
      label: 'Cancel Settlement',
      placement: 'dropdown',
      visibleWhen: (record) => Boolean(record?.can_cancel),
      confirm: {
        title: 'Cancel Loan Settlement',
        message: 'Payroll will carry on deducting this loan as usual.',
        confirmLabel: 'Cancel Settlement',
        variant: 'danger',
        icon: 'solar:close-circle-broken',
      },
    },
    DELETE_ACTION,
    HISTORY,
  ],
  detailsExtraPermissions: ['create', 'receive', 'void'],
});

/** The same settlement, opened by the employee who owes the loan. */
export const MY_LOAN_SETTLEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_LOANS, {
  queryKey: 'my-loan-settlements',
  modelName: 'Loan Settlement',
  apiBasePath: '/api/service_payroll/loan/employee/settlements',
  isHrm: true,
  detailsActions: [
    SUBMIT_ACTION,
    EDIT_ACTION,
    {
      key: CANCEL,
      permission: 'submit',
      label: 'Withdraw Request',
      placement: 'dropdown',
      requiresReason: false,
      visibleWhen: (record) => Boolean(record?.can_cancel),
      confirm: {
        title: 'Withdraw Settlement Request',
        message: 'Take this request back? Your salary deduction carries on as usual.',
        confirmLabel: 'Withdraw',
        variant: 'danger',
        icon: 'solar:close-circle-broken',
      },
    },
    DELETE_ACTION,
  ],
  detailsExtraPermissions: ['create'],
});

export default LOAN_REPAYMENTS_CONFIG;
