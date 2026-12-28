import { describe, it, expect } from 'vitest';
import { partitionActions } from '@/core/components/details/resolveAction';
import { HR_SALARY_APPRAISAL_CONFIG } from '@/app/(admin)/salary-appraisal/hr-salary-appraisal/config/module.config';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '@/app/(admin)/salary-appraisal/employee-salary-increment-management/config/module.config';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '@/app/(admin)/salary-appraisal/employee-salary-increment-request/config/module.config';

const noop = () => {};
const handlers = { submit: noop, edit: noop, delete: noop, cancel: noop, history: noop };
const can = { view: true, update: true, delete: true, cancel: true, submit: true, auditView: true };

const actionsFor = (config, isDraft) => {
  const record = { can_submit: isDraft, can_edit: isDraft, can_delete: isDraft, can_cancel: false };
  const { primaryActions, dropdownActions } = partitionActions(config.detailsActions, { record, can, handlers });
  return [primaryActions.map((a) => a.key), dropdownActions.map((a) => a.key)];
};

describe('salary appraisal details page actions', () => {
  it.each([
    ['promotion / appraisal', HR_SALARY_APPRAISAL_CONFIG, ['history']],
    ['increment management', EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG, ['history']],
    ['own increment request', EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG, []],
  ])('%s: Submit is a button and the rest are in the dropdown, for drafts only', (_, config, always) => {
    expect(actionsFor(config, true)).toEqual([['submit'], ['edit', 'delete', ...always]]);
    expect(actionsFor(config, false)).toEqual([[], always]);
  });
});
