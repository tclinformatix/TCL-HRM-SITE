import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { z } from 'zod';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import {
  CrudForm,
  CrudFormModal,
  CrudFormCard,
  FormFieldRenderer,
} from '@/core/components/form';

import { FormProvider } from 'react-hook-form';

// Mock CrudModal to render cleanly in renderToStaticMarkup without browser portals
vi.mock('@/core/components/crud/CrudModal', () => ({
  CrudModal: ({ show, title, submitLabel, form, children }) => {
    const body = form ? (
      <FormProvider {...form}>
        <div data-testid="modal-body">{children}</div>
      </FormProvider>
    ) : (
      <div data-testid="modal-body">{children}</div>
    );
    return (
      <div data-testid="mock-crud-modal" data-show={String(show)}>
        <div data-testid="modal-title">{title}</div>
        {body}
        <button type="submit">{submitLabel}</button>
      </div>
    );
  },
  default: ({ show, title, submitLabel, form, children }) => {
    const body = form ? (
      <FormProvider {...form}>
        <div data-testid="modal-body">{children}</div>
      </FormProvider>
    ) : (
      <div data-testid="modal-body">{children}</div>
    );
    return (
      <div data-testid="mock-crud-modal" data-show={String(show)}>
        <div data-testid="modal-title">{title}</div>
        {body}
        <button type="submit">{submitLabel}</button>
      </div>
    );
  },
}));

// Mock Dropdown Registry to avoid async network requests
vi.mock('@/context/DropdownRegistryContext', () => ({
  useDropdownRegistry: () => ({
    getDropdownData: () => [],
    fetchDropdownData: vi.fn(),
  }),
}));

const testSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required'),
  age: z.coerce.number().min(18),
  is_active: z.boolean().default(true),
  notes: z.string().optional(),
});

const testFormConfig = {
  modelName: 'Employee Profile',
  schema: testSchema,
  defaultValues: {
    name: '',
    code: '',
    age: 25,
    is_active: true,
    notes: '',
  },
  fields: [
    {
      name: 'name',
      label: 'Full Name',
      type: 'text',
      placeholder: 'Enter full name',
      required: true,
      col: 6,
    },
    {
      name: 'code',
      label: 'Employee Code',
      type: 'text',
      required: true,
      col: 6,
      editDisabled: true,
    },
    {
      name: 'age',
      label: 'Age',
      type: 'number',
      col: 6,
      min: 18,
      max: 65,
    },
    {
      name: 'notes',
      label: 'Notes',
      type: 'textarea',
      col: 12,
      when: (values) => values.age > 20,
    },
    {
      name: 'secret_reason',
      label: 'Secret Reason',
      type: 'text',
      col: 12,
      when: () => false, // Always hidden
    },
  ],
};

function TestWrapper({ children }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

describe('Universal CrudForm Engine Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all configured visible fields with labels and column classes', () => {
    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudForm formConfig={testFormConfig} onSubmit={vi.fn()} />
      </TestWrapper>
    );

    expect(html.includes('Full Name')).toBe(true);
    expect(html.includes('Employee Code')).toBe(true);
    expect(html.includes('Age')).toBe(true);
    expect(html.includes('col-md-6')).toBe(true);
    expect(html.includes('Create Record')).toBe(true);
  });

  it('honors conditional visibility via the "when" property', () => {
    // age is 25 in defaultValues, so notes (when age > 20) SHOULD be visible
    // but secret_reason (when returns false) MUST NOT be visible
    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudForm formConfig={testFormConfig} onSubmit={vi.fn()} />
      </TestWrapper>
    );

    expect(html.includes('Notes')).toBe(true);
    expect(html.includes('Secret Reason')).toBe(false);
  });

  it('evaluates editDisabled on fields in edit mode and updates submit button label', () => {
    const record = {
      id: 'emp-101',
      name: 'John Doe',
      code: 'EMP001',
      age: 30,
    };

    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudForm
          formConfig={testFormConfig}
          record={record}
          isEdit={true}
          onSubmit={vi.fn()}
        />
      </TestWrapper>
    );

    // Save Changes button in edit mode
    expect(html.includes('Save Changes')).toBe(true);

    // Employee code should have disabled attribute because editDisabled: true
    expect(html.includes('disabled=""')).toBe(true);
  });

  it('renders beforeFields, afterFields, and cancel button when configured', () => {
    const handleCancel = vi.fn();
    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudForm
          formConfig={testFormConfig}
          onSubmit={vi.fn()}
          onCancel={handleCancel}
          cancelLabel="Discard"
          beforeFields={<div data-testid="before-slot">Top Banner</div>}
          afterFields={<div data-testid="after-slot">Bottom Notes</div>}
        />
      </TestWrapper>
    );

    expect(html.includes('Top Banner')).toBe(true);
    expect(html.includes('Bottom Notes')).toBe(true);
    expect(html.includes('Discard')).toBe(true);
  });
});

describe('CrudFormCard Component Suite', () => {
  it('renders form inside a Bootstrap Card with title, subtitle, and badge', () => {
    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudFormCard
          formConfig={testFormConfig}
          title="Profile Settings"
          subtitle="Manage your personal identification"
          badge="Required"
          badgeVariant="warning"
          onSubmit={vi.fn()}
        />
      </TestWrapper>
    );

    expect(html.includes('Profile Settings')).toBe(true);
    expect(html.includes('Manage your personal identification')).toBe(true);
    expect(html.includes('Required')).toBe(true);
    expect(html.includes('card')).toBe(true);
    expect(html.includes('Full Name')).toBe(true);
  });
});

describe('CrudFormModal Component Suite', () => {
  it('renders modal with declarative title and submit label', () => {
    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudFormModal
          show={true}
          onHide={vi.fn()}
          formConfig={testFormConfig}
          onSubmit={vi.fn()}
        />
      </TestWrapper>
    );

    expect(html.includes('Create Employee Profile')).toBe(true);
    expect(html.includes('Full Name')).toBe(true);
  });

  it('dynamically adapts title and submit label in edit mode', () => {
    const record = { id: 1, name: 'Jane' };
    const html = renderToStaticMarkup(
      <TestWrapper>
        <CrudFormModal
          show={true}
          onHide={vi.fn()}
          record={record}
          isEdit={true}
          formConfig={testFormConfig}
          onSubmit={vi.fn()}
        />
      </TestWrapper>
    );

    expect(html.includes('Edit Employee Profile')).toBe(true);
    expect(html.includes('Save Changes')).toBe(true);
  });
});

const sampleFormConfig = {
  modelName: 'Salary Appraisal Setting',
  schema: z.object({
    company: z.union([z.string(), z.number()]),
    policy: z.union([z.string(), z.number()]),
    month: z.number(),
    date: z.number(),
    skip_employees: z.array(z.string()).optional(),
  }),
  editSchema: z.object({
    policy: z.union([z.string(), z.number()]),
    month: z.number(),
    date: z.number(),
  }),
  transformSubmit: (data, { isEdit, record }) => {
    if (isEdit) {
      return {
        policy: data.policy,
        date: Number(data.date),
        month: Number(data.month),
        skip_employees: Array.isArray(data.skip_employees)
          ? data.skip_employees
          : (record?.skip_employees || []),
      };
    }
    return data;
  },
  fields: [
    {
      name: 'company',
      label: 'Company',
      type: 'dropdown',
      registryType: 'company',
      required: true,
      col: 12,
      editDisabled: true,
    },
    {
      name: 'policy',
      label: 'Appraisal Policy Percentage',
      type: 'percent',
      required: true,
      col: 12,
    },
    {
      name: 'month',
      label: 'Execution Month',
      type: 'dropdown',
      required: true,
      col: 6,
    },
    {
      name: 'date',
      label: 'Execution Day of Month',
      type: 'number',
      required: true,
      col: 6,
    },
    {
      name: 'skip_employees',
      label: 'Exempted Employees',
      type: 'multiSelect',
      registryType: 'employee',
      col: 12,
      dependsOn: 'company',
      disabled: ({ company }) => !company,
    },
  ],
};

describe('Form Configuration Contract', () => {
  it('adheres to form config contract with schema, editSchema, and reactive fields', () => {
    expect(sampleFormConfig.modelName).toBe('Salary Appraisal Setting');
    expect(sampleFormConfig.schema).toBeDefined();
    expect(sampleFormConfig.editSchema).toBeDefined();
    expect(Array.isArray(sampleFormConfig.fields)).toBe(true);
    expect(sampleFormConfig.fields.length).toBeGreaterThanOrEqual(4);

    // Verify company field has editDisabled: true
    const companyField = sampleFormConfig.fields.find(
      (f) => f.name === 'company'
    );
    expect(companyField).toBeDefined();
    expect(companyField.editDisabled).toBe(true);

    // Verify skip_employees depends on company
    const skipField = sampleFormConfig.fields.find(
      (f) => f.name === 'skip_employees'
    );
    expect(skipField).toBeDefined();
    expect(skipField.dependsOn).toBe('company');
    expect(typeof skipField.disabled).toBe('function');
    expect(skipField.disabled({ company: '' })).toBe(true);
    expect(skipField.disabled({ company: '1' })).toBe(false);
  });

  it('transforms submission payload correctly in edit mode preserving exemptions', () => {
    const { transformSubmit } = sampleFormConfig;
    expect(typeof transformSubmit).toBe('function');

    const rawData = {
      company: '1',
      policy: '7.5',
      month: '8',
      date: '15',
    };

    const editPayload = transformSubmit(rawData, {
      isEdit: true,
      record: { id: 99, skip_employees: ['EMP001', 'EMP002'] },
    });

    expect(editPayload).toEqual({
      policy: '7.5',
      date: 15,
      month: 8,
      skip_employees: ['EMP001', 'EMP002'],
    });

    // In create mode, passes data through untouched
    const createPayload = transformSubmit(rawData, { isEdit: false });
    expect(createPayload).toEqual(rawData);
  });
});
