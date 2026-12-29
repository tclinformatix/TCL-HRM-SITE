import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockDhakaDate = '2026-12-14';
const mockUseDropdownSource = vi.fn();
const mockDatePickerProps = [];

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: () => <span data-testid="icon" />,
}));

vi.mock('@/components/orgchart/OrgChart', () => ({
  default: () => <div data-testid="org-chart" />,
}));

vi.mock('@/app/(admin)/employees/employee-hierarchy/hooks/useHierarchyGraph', () => ({
  useHierarchyGraph: () => ({
    nodes: [],
    edges: [],
    stats: { node_count: 1 },
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

vi.mock('@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi', () => ({
  employeeDetailAPI: {
    getPersonalDetailsUtils: vi.fn().mockResolvedValue({
      gender_choice_list: { male: 'Male' },
      marital_choice: { Single: 'Single' },
      religion_choice: { Islam: 'Islam' },
      blood_group_choice: { 'O+': 'O+' },
    }),
  },
}));

vi.mock('@/app/(admin)/employees/employee-list/utils/employeeApi', () => ({
  employeeApi: {
    getUtils: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('@/components/details/EmployeeSectionCard', () => ({
  default: ({ title, isEditing, onEdit, onCancel, editContent, children }) => (
    <section data-section={title}>
      <button type="button" onClick={onEdit}>
        Edit {title}
      </button>
      {isEditing && (
        <button type="button" onClick={onCancel}>
          Cancel {title}
        </button>
      )}
      {isEditing ? editContent : children}
    </section>
  ),
  EmployeeDetailField: ({ label, value }) => (
    <div data-field={label}>{value}</div>
  ),
  EmployeeStatusBadge: ({ status }) => <span>{status}</span>,
}));

vi.mock('@/core', async () => {
  const actual = await vi.importActual('@/core');
  return {
    ...actual,
    todayDhaka: () => mockDhakaDate,
    useFeaturePermissions: () => ({
      loading: false,
      can: { view: true, update: true, auditView: false, auditViewModel: false },
    }),
    useDropdownSource: (...args) => mockUseDropdownSource(...args),
    RHFDatePicker: (props) => {
      mockDatePickerProps.push(props);
      return <input data-testid={`datepicker-${props.name}`} data-max={props.max || ''} readOnly />;
    },
    RHFTextInput: ({ name }) => <input data-testid={`text-${name}`} readOnly />,
    UniversalDatePicker: ({ name }) => <input data-testid={`udp-${name}`} readOnly />,
    HistoryViewModal: () => null,
    RecordHistoryModal: () => null,
  };
});

import PersonalInfoStep from '@/app/(admin)/employee-onboarding/add-employee/components/steps/PersonalInfoStep';
import BasicInfoTab from '@/app/(admin)/employees/[employeeId]/components/BasicInfoTab';
import ReportingTab from '@/app/(admin)/employees/[employeeId]/components/ReportingTab';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

function PersonalInfoStepHarness({ tick }) {
  const { control } = useForm({
    defaultValues: {
      employee_gender: 'male',
      employee_date_of_birth: '',
      employee_fathers_name: '',
      employee_mothers_name: '',
      employee_religion: 'Islam',
      employee_marital_status: 'Single',
      employee_spouse_name: '',
      employee_blood_group: '',
    },
  });
  return (
    <div data-tick={tick}>
      <PersonalInfoStep control={control} isActive />
    </div>
  );
}

describe('Day 4 CodeRabbit TDD Fixes', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    mockDhakaDate = '2026-12-14';
    mockDatePickerProps.length = 0;
    mockUseDropdownSource.mockReset();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('recomputes maxBirthDate in PersonalInfoStep when Dhaka date crosses midnight and clamps Feb 29', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(['onboarding-personal-utils'], {
      gender_choice_list: { male: 'Male' },
      marital_choice: { Single: 'Single' },
      religion_choice: { Islam: 'Islam' },
      blood_group_choice: { 'O+': 'O+' },
    });

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <PersonalInfoStepHarness tick={1} />
        </QueryClientProvider>
      );
    });

    const dobInput = container.querySelector('[data-testid="datepicker-employee_date_of_birth"]');
    expect(dobInput?.getAttribute('data-max')).toBe('2008-12-14');

    // Cross Dhaka midnight while component remains mounted
    mockDhakaDate = '2026-12-15';
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <PersonalInfoStepHarness tick={2} />
        </QueryClientProvider>
      );
    });
    expect(dobInput?.getAttribute('data-max')).toBe('2008-12-15');

    // Leap day Feb 29 must clamp to Feb 28
    mockDhakaDate = '2028-02-29';
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <PersonalInfoStepHarness tick={3} />
        </QueryClientProvider>
      );
    });
    expect(dobInput?.getAttribute('data-max')).toBe('2010-02-28');
  });

  it('restores saved company scope in BasicInfoTab when editing is cancelled after switching companies', async () => {
    mockUseDropdownSource.mockImplementation((type, opts) => {
      if (type === 'company') {
        return {
          options: [
            { value: '1', label: 'Company One', raw: { name: 'Company One' } },
            { value: '2', label: 'Company Two', raw: { name: 'Company Two' } },
          ],
          isLoading: false,
          hasMore: false,
          nextUrl: null,
          fetchOptions: null,
        };
      }
      if (type === 'department') {
        const companyId = String(opts?.companyId || '');
        return {
          options:
            companyId === '1'
              ? [{ value: '10', label: 'Engineering', raw: { name: 'Engineering' } }]
              : [{ value: '20', label: 'Sales', raw: { name: 'Sales' } }],
          isLoading: false,
          hasMore: false,
          nextUrl: null,
          fetchOptions: null,
        };
      }
      return { options: [], isLoading: false, hasMore: false, nextUrl: null, fetchOptions: null };
    });

    const employee = {
      id: 99,
      employee_id: 'EMP-99',
      employee_first_name: 'Alice',
      employee_company: 1,
      employee_department: 10,
      employee_status: 'Active',
    };

    await act(async () => {
      root.render(<BasicInfoTab employee={employee} onRefresh={vi.fn()} />);
    });

    expect(container.querySelector('[data-field="Department"]')?.textContent).toBe('Engineering');

    // Start editing Employment Details
    const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Edit Employment Details')
    );
    await act(async () => {
      editBtn.click();
    });

    // Open Company dropdown and pick Company Two
    const companyTrigger = container.querySelector('[data-name="employee_company"] .form-control');
    await act(async () => {
      companyTrigger.click();
    });
    const companyTwoOption = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Company Two')
    );
    await act(async () => {
      companyTwoOption.click();
    });

    // Cancel editing — saved company 1 scope must be restored so Department stays "Engineering"
    const cancelBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Cancel Employment Details')
    );
    await act(async () => {
      cancelBtn.click();
    });

    expect(container.querySelector('[data-field="Department"]')?.textContent).toBe('Engineering');
  });

  it('gives ReportingTab direction dropdown an explicit accessible name', async () => {
    const employee = {
      employee_id: 'EMP-42',
      employee_company: 1,
    };

    await act(async () => {
      root.render(<ReportingTab employee={employee} />);
    });

    const combobox = container.querySelector('[role="combobox"][aria-label="Reporting graph direction"]');
    expect(combobox).not.toBeNull();
    expect(combobox.getAttribute('tabindex')).toBe('0');
  });

  it('connects PersonalInfoStep comboboxes to their visible labels via aria-labelledby', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(['onboarding-personal-utils'], {
      gender_choice_list: { male: 'Male' },
      marital_choice: { Single: 'Single' },
      religion_choice: { Islam: 'Islam' },
      blood_group_choice: { 'O+': 'O+' },
    });

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <PersonalInfoStepHarness tick={1} />
        </QueryClientProvider>
      );
    });

    for (const [field, expectedText] of [
      ['employee_gender', 'Gender'],
      ['employee_religion', 'Religion'],
      ['employee_marital_status', 'Marital Status'],
      ['employee_blood_group', 'Blood Group'],
    ]) {
      const combobox = container.querySelector(`[data-name="${field}"] [role="combobox"]`);
      expect(combobox).not.toBeNull();
      const labelledBy = combobox.getAttribute('aria-labelledby');
      expect(labelledBy).toBeTruthy();
      const labelEl = container.querySelector(`#${labelledBy}`);
      expect(labelEl?.textContent).toContain(expectedText);
    }
  });

  it('supports combobox keyboard open/navigate/select/escape and listbox option semantics with Load More outside listbox', async () => {
    const onValueChange = vi.fn();
    const options = [
      { value: 'both', label: 'Managers and reports' },
      { value: 'up', label: 'Managers only' },
      { value: 'down', label: 'Reports only' },
    ];

    await act(async () => {
      root.render(
        <UniversalSearchableDropdown
          options={options}
          value="both"
          onValueChange={onValueChange}
          aria-label="Graph direction"
          searchable={false}
          hasMore={true}
          onLoadMore={vi.fn()}
          renderInPortal={false}
        />
      );
    });

    const combobox = container.querySelector('[role="combobox"][aria-label="Graph direction"]');
    expect(combobox).not.toBeNull();
    expect(combobox.getAttribute('tabindex')).toBe('0');

    // Open with ArrowDown
    await act(async () => {
      combobox.focus();
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    const listbox = container.querySelector('[role="listbox"]');
    expect(listbox).not.toBeNull();
    expect(combobox.getAttribute('aria-controls')).toBe(listbox.id);

    const renderedOptions = listbox.querySelectorAll('[role="option"]');
    expect(renderedOptions.length).toBe(3);
    expect(renderedOptions[0].getAttribute('aria-selected')).toBe('true');
    expect(renderedOptions[1].getAttribute('aria-selected')).toBe('false');

    // Load More button must live outside role="listbox"
    const loadMoreBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Load More')
    );
    expect(loadMoreBtn).toBeTruthy();
    expect(listbox.contains(loadMoreBtn)).toBe(false);

    // Move down to "Managers only" and select with Enter
    await act(async () => {
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    await act(async () => {
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onValueChange).toHaveBeenCalledWith('up', expect.objectContaining({ value: 'up' }));
    expect(combobox.getAttribute('aria-expanded')).toBe('false');

    // Reopen with Enter and dismiss with Escape, returning focus to combobox
    await act(async () => {
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    await act(async () => {
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(combobox);
  });

  it('sets aria-multiselectable on listbox when isMulti is enabled', async () => {
    await act(async () => {
      root.render(
        <UniversalSearchableDropdown
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
          value={['a']}
          isMulti
          aria-label="Multi test"
          searchable={false}
          renderInPortal={false}
        />
      );
    });

    const combobox = container.querySelector('[role="combobox"][aria-label="Multi test"]');
    await act(async () => {
      combobox.click();
    });

    const listbox = container.querySelector('[role="listbox"]');
    expect(listbox?.getAttribute('aria-multiselectable')).toBe('true');
  });

  it('blocks keyboard selection and suppresses aria-activedescendant while options are loading', async () => {
    const onValueChange = vi.fn();

    await act(async () => {
      root.render(
        <UniversalSearchableDropdown
          options={[{ value: '1', label: 'Stale Option' }]}
          value={null}
          onValueChange={onValueChange}
          aria-label="Async list"
          loading={true}
          searchable={false}
          renderInPortal={false}
        />
      );
    });

    const combobox = container.querySelector('[role="combobox"][aria-label="Async list"]');
    await act(async () => {
      combobox.focus();
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    expect(combobox.getAttribute('aria-expanded')).toBe('true');
    expect(combobox.getAttribute('aria-activedescendant')).toBeNull();

    await act(async () => {
      combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps a keyboard Tab route to Load More and closes only when focus leaves the widget', async () => {
    const outsideButton = document.createElement('button');
    outsideButton.textContent = 'Outside';
    document.body.appendChild(outsideButton);

    try {
      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[
              { value: '1', label: 'First' },
              { value: '2', label: 'Second' },
            ]}
            value="1"
            aria-label="Paged list"
            searchable={false}
            hasMore={true}
            onLoadMore={vi.fn()}
            renderInPortal={false}
          />
        );
      });

      const combobox = container.querySelector('[role="combobox"][aria-label="Paged list"]');
      await act(async () => {
        combobox.focus();
        combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      });
      expect(combobox.getAttribute('aria-expanded')).toBe('true');

      // Tab from trigger moves focus into Load More without closing the popup
      await act(async () => {
        combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      });
      const loadMoreBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Load More')
      );
      expect(combobox.getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(loadMoreBtn);

      // Moving focus outside the widget closes the popup
      await act(async () => {
        outsideButton.focus();
      });
      expect(combobox.getAttribute('aria-expanded')).toBe('false');
    } finally {
      outsideButton.remove();
    }
  });

  it('exposes combobox active-descendant on the focused search input in searchable mode and scrolls active option into view', async () => {
    const scrollSpy = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollSpy;

    try {
      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[
              { value: 'a', label: 'Alpha' },
              { value: 'b', label: 'Beta' },
              { value: 'c', label: 'Gamma' },
            ]}
            value="a"
            aria-label="Searchable picker"
            searchable={true}
            renderInPortal={false}
          />
        );
      });

      const trigger = container.querySelector('[data-name="dropdown"] > [role="combobox"]');
      await act(async () => {
        trigger.click();
      });

      const searchInput = container.querySelector('input[role="combobox"]');
      const listbox = container.querySelector('[role="listbox"]');
      expect(searchInput).not.toBeNull();
      expect(searchInput.getAttribute('aria-controls')).toBe(listbox.id);
      expect(searchInput.getAttribute('aria-label')).toBe('Searchable picker');
      expect(searchInput.getAttribute('aria-activedescendant')).toBe(`${listbox.id}-opt-0`);
      expect(trigger.getAttribute('aria-activedescendant')).toBeNull();
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'nearest' });

      scrollSpy.mockClear();
      await act(async () => {
        searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      });
      expect(searchInput.getAttribute('aria-activedescendant')).toBe(`${listbox.id}-opt-1`);
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'nearest' });
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });
});
