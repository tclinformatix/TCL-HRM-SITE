import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/utils/httpClient';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => '/employee-onboarding/onboarding-requests/9/edit',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: '9' }),
}));

import AddEmployee from '../components/AddEmployee';

const REQUEST = {
  id: 9,
  company: 1,
  decided_by_name: 'Mina',
  decision_comment: 'Wrong department',
  form: {
    employee_id: 'ONB100',
    employee_company: 1,
    employee_appointment_location: 2,
    employee_working_location: 2,
    employee_department: 3,
    employee_designation: 4,
    employee_status: 'Active',
    employee_first_name: 'Nadia',
    employee_hiring_date: '2025-01-01',
    employee_joining_date: '2025-01-05',
    employee_gender: 'female',
    employee_fathers_name: 'Karim Rahman',
    employee_mothers_name: 'Salma Rahman',
    employee_marital_status: 'Single',
    employee_date_of_birth: '1995-05-10',
    employee_personal_contact_no: '+8801711111111',
    employee_personal_email: 'nadia@example.com',
    employee_present_address: 'Dhaka',
    employee_permanent_address: 'Dhaka',
    employee_highest_achieved_degree: 'Bachelor',
    employee_highest_achieving_institution_name: 'BUET',
    employee_nationality: 'Bangladeshi',
    employee_national_id: '1234567890',
    salary_structure: 10,
    effective_from: '2025-01-05',
    workshift: 1,
    schedule_effective_from: '2025-01-05',
    schedule_is_current: true,
    emergency_contacts: [
      {
        employee_emergency_contact_name: 'Rahim',
        employee_emergency_contact_relationship: 'Father',
        employee_emergency_contact_no: '+8801811111111',
      },
    ],
  },
  changes: [
    { index: 0, fields: [{ name: 'employee_department', label: 'Department', new: 'IT' }] },
    { index: 1, fields: [{ name: 'bank_document', label: 'Bank Document', new: 'cheque.pdf' }] },
  ],
  documents: [
    { id: 77, operation_index: 1, field_name: 'bank_document', name: 'cheque.pdf', url: 'http://x/c' },
  ],
};

describe('Edit & Resubmit', () => {
  let container;
  let root;
  const button = (text) =>
    [...container.querySelectorAll('button')].find((item) => item.textContent.trim() === text);
  const click = async (element) => {
    await act(async () => {
      element.click();
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    push.mockClear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(http, 'get').mockResolvedValue({});
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it('starts filled, keeps the employee ID, and sends the same request again', async () => {
    const patch = vi.spyOn(http, 'patch').mockResolvedValue({
      success: true,
      message: 'Resubmitted for approval.',
      onboarding_request_id: 9,
    });
    await act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <AddEmployee
            companies={[{ id: 1, name: 'Onboard Co' }]}
            uiPermissions={{ canView: true, canCreate: true, isReadOnly: false }}
            request={REQUEST}
          />
        </QueryClientProvider>
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(container.textContent).toContain('Wrong department');
    expect(container.textContent).toContain('Bank Document: cheque.pdf');
    await click(button('Remove'));

    for (let step = 0; step < 12 && !button('Resubmit for Approval'); step += 1) {
      // eslint-disable-next-line no-await-in-loop
      await click(button('Next Step'));
    }
    await click(button('Resubmit for Approval'));

    expect(patch).toHaveBeenCalledTimes(1);
    const [url, formData] = patch.mock.calls[0];
    expect(url).toMatch(/employee-onboarding-requests\/9\/resubmit\/$/);
    expect(formData.get('employee_id')).toBe('ONB100');
    expect(formData.get('employee_department')).toBe('3');
    expect(formData.get('effective_from')).toBe('2025-01-05');
    expect(formData.get('removed_documents')).toBe('[77]');
    expect(push).toHaveBeenCalledWith('/employee-onboarding/onboarding-requests/9?company=1');
  });
});
