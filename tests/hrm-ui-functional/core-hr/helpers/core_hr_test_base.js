/**
 * Core HR Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable :3000 + New @/core :3001) shared fixtures,
 * API mocks, RBAC contexts, and dual-dropdown helpers for Core HR:
 *   01. Generate Documents (`/core-hr/generate-documents`)
 */

import { expect } from '@playwright/test';
import {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit,
  setupBusinessCompanyMockRoutes,
  createRestrictedBcContext,
  assertPageHeading,
  getFieldByLabel,
  selectBcDropdownOption,
  closeAnyOpenModal,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../../business-company/helpers/business_company_test_base';
import { pickCalendarDay } from '../../leave/helpers/leave_test_base';

export {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit,
  assertPageHeading,
  getFieldByLabel,
  selectBcDropdownOption,
  closeAnyOpenModal,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
};

export const MOCK_DOCUMENT_TEMPLATES = [
  {
    id: 1,
    name: 'Appointment Letter',
    description: 'Standard permanent employee appointment letter with compensation schedule.',
  },
  {
    id: 2,
    name: 'Confirmation Letter',
    description: 'Probation completion and permanent employment confirmation letter.',
  },
  {
    id: 3,
    name: 'Experience Certificate',
    description: 'Official service verification and tenure certificate for employees.',
  },
];

export const MOCK_CORE_HR_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited' },
  { id: 2, name: 'Nexora Technologies Ltd' },
];

export const MOCK_CORE_HR_LOCATIONS = [
  { id: 301, name: 'Corporate Headquarters', company: 1, location_type: 'HQ' },
  { id: 302, name: 'Chattogram Factory', company: 1, location_type: 'FACTORY' },
  { id: 303, name: 'Nexora Banani Hub', company: 2, location_type: 'HQ' },
];

export const MOCK_CORE_HR_DEPARTMENTS = [
  { id: 501, name: 'Software Engineering', location: 301 },
  { id: 502, name: 'Human Resources', location: 301 },
  { id: 503, name: 'Plant Operations', location: 302 },
  { id: 504, name: 'Cloud Platform', location: 303 },
];

export const MOCK_CORE_HR_DESIGNATIONS = [
  { id: 601, title: 'Senior Software Engineer', name: 'Senior Software Engineer', company: 1 },
  { id: 602, title: 'HR Executive', name: 'HR Executive', company: 1 },
  { id: 603, title: 'Principal Architect', name: 'Principal Architect', company: 2 },
];

export const MOCK_CORE_HR_EMPLOYEES = [
  {
    employee_id: 'TCL1001',
    employee_full_name: 'Arif Rahman',
    employee_photo: null,
    employee_company: 1,
    employee_working_location: 301,
    employee_department: 501,
    employee_department_name: 'Software Engineering',
    employee_designation_name: 'Senior Software Engineer',
  },
  {
    employee_id: 'TCL1002',
    employee_full_name: 'Nadia Islam',
    employee_photo: null,
    employee_company: 1,
    employee_working_location: 301,
    employee_department: 502,
    employee_department_name: 'Human Resources',
    employee_designation_name: 'HR Executive',
  },
  {
    employee_id: 'NXT2001',
    employee_full_name: 'Tariq Ahmed',
    employee_photo: null,
    employee_company: 2,
    employee_working_location: 303,
    employee_department: 504,
    employee_department_name: 'Cloud Platform',
    employee_designation_name: 'Principal Architect',
  },
];

export const MOCK_SALARY_STRUCTURES = [
  {
    id: 801,
    structure_name: 'Senior Engineering Grade A',
    company_name: 'Tanvir Constructions Limited',
    base_salary: 95000,
    min_salary: 80000,
    max_salary: 130000,
    description: 'Standard engineering compensation structure with house rent & medical.',
    allowances_count: 3,
    deductions_count: 2,
  },
  {
    id: 802,
    structure_name: 'Executive Operations Grade B',
    company_name: 'Tanvir Constructions Limited',
    base_salary: 55000,
    min_salary: 45000,
    max_salary: 75000,
    description: 'Operations & HR executive grade.',
    allowances_count: 2,
    deductions_count: 1,
  },
];

export const setupCoreHrMockRoutes = setupBusinessCompanyMockRoutes;
export const createRestrictedCoreHrContext = createRestrictedBcContext;

/**
 * Dual-architecture date filler for Core HR New Employee form (handles both native input[type="date"]
 * on Old FE and UniversalDatePicker / text input on New @/core FE).
 */
export async function fillCoreHrDate(modal, labelRegex, isoDate) {
  const input = getFieldByLabel(modal, labelRegex);
  if (await input.isVisible({ timeout: 3000 }).catch(() => false)) {
    const type = (await input.getAttribute('type')) || '';
    const isReadonly = (await input.getAttribute('readonly')) !== null;
    if (type === 'date' && !isReadonly) {
      await input.fill(isoDate);
      return;
    }
    if (!isReadonly) {
      await input.fill(isoDate);
      return;
    }
  }
  const day = Number(String(isoDate).split('-')[2]) || 15;
  await pickCalendarDay(modal.page(), modal, labelRegex, day, 0);
}
