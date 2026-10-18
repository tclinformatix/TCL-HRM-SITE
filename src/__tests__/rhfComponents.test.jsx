import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { useForm, FormProvider } from 'react-hook-form';

import {
  RHFTextInput,
  RHFNumberInput,
  RHFSwitch,
  RHFCheckbox,
  RHFCheckboxGroup,
  RHFRadioGroup,
  RHFFileInput,
  RHFSearchableDropdown,
  RHFMultiSelectDropdown,
  RHFTimePicker,
  RHFCompanyFilter,
} from '@/components/form/rhf';
import GlobalDropdown from '@/components/form/GlobalDropdown';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function FormWrapper({ defaultValues = {}, children }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const methods = useForm({ defaultValues });
  return (
    <QueryClientProvider client={queryClient}>
      <FormProvider {...methods}>
        <form>
          {children}
        </form>
      </FormProvider>
    </QueryClientProvider>
  );
}

describe('Global RHF Components Suite', () => {
  it('RHFCheckbox: renders single boolean checkbox markup with label', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ is_active: true }}>
        <RHFCheckbox name="is_active" label="Is Active" />
      </FormWrapper>
    );

    expect(html.includes('Is Active')).toBe(true);
    expect(html.includes('type="checkbox"')).toBe(true);
    expect(html.includes('checked=""')).toBe(true);
  });

  it('RHFCheckboxGroup: renders multiple options inside scrollable container', () => {
    const options = [
      { value: 'mon', label: 'Monday' },
      { value: 'tue', label: 'Tuesday' },
    ];

    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ working_days: ['mon'] }}>
        <RHFCheckboxGroup
          name="working_days"
          label="Working Days"
          options={options}
          required
        />
      </FormWrapper>
    );

    expect(html.includes('Working Days')).toBe(true);
    expect(html.includes('Monday')).toBe(true);
    expect(html.includes('Tuesday')).toBe(true);
    expect(html.includes('max-height:250px')).toBe(true);
  });

  it('RHFRadioGroup: renders mutually exclusive radio options', () => {
    const options = [
      { value: 'auto', label: 'Automatic' },
      { value: 'manual', label: 'Manual' },
    ];

    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ mode: 'auto' }}>
        <RHFRadioGroup name="mode" label="Execution Mode" options={options} inline />
      </FormWrapper>
    );

    expect(html.includes('Execution Mode')).toBe(true);
    expect(html.includes('Automatic')).toBe(true);
    expect(html.includes('Manual')).toBe(true);
    expect(html.includes('type="radio"')).toBe(true);
  });

  it('RHFFileInput: renders file upload control and label', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ document: null }}>
        <RHFFileInput name="document" label="Document Attachment" accept=".pdf" required />
      </FormWrapper>
    );

    expect(html.includes('Document Attachment')).toBe(true);
    expect(html.includes('type="file"')).toBe(true);
    expect(html.includes('accept=".pdf"')).toBe(true);
  });

  it('RHFTimePicker: renders time input with icon and boundaries', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ start_time: '09:00' }}>
        <RHFTimePicker name="start_time" label="Shift Start Time" required />
      </FormWrapper>
    );

    expect(html.includes('Shift Start Time')).toBe(true);
    expect(html.includes('type="time"')).toBe(true);
    expect(html.includes('value="09:00"')).toBe(true);
  });

  it('RHFSearchableDropdown: renders searchable dropdown with label and options', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ week_start: 'monday' }}>
        <RHFSearchableDropdown
          name="week_start"
          label="Week Start"
          options={[
            { value: 'monday', label: 'Monday' },
            { value: 'sunday', label: 'Sunday' },
          ]}
        />
      </FormWrapper>
    );

    expect(html.includes('Week Start')).toBe(true);
    expect(html.includes('rhf-searchable-dropdown')).toBe(true);
  });

  it('RHFMultiSelectDropdown: renders multi-select dropdown container', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ tags: ['1', '2'] }}>
        <RHFMultiSelectDropdown
          name="tags"
          label="Tags"
          items={[{ id: '1', name: 'Alpha' }, { id: '2', name: 'Beta' }]}
        />
      </FormWrapper>
    );

    expect(html.includes('Tags')).toBe(true);
    expect(html.includes('rhf-multiselect-dropdown')).toBe(true);
  });

  it('RHFCompanyFilter: renders hidden input when only 1 company exists', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ company: '' }}>
        <RHFCompanyFilter
          options={[{ id: 1, name: 'Acme Corp' }]}
          valueKey="id"
        />
      </FormWrapper>
    );

    expect(html.includes('type="hidden"')).toBe(true);
    expect(html.includes('value="1"')).toBe(true);
    expect(html.includes('rhf-company-filter')).toBe(false);
  });

  it('RHFCompanyFilter: renders full dropdown wrapper when multiple companies exist', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ company: '' }}>
        <RHFCompanyFilter
          options={[
            { id: 1, name: 'Acme Corp' },
            { id: 2, name: 'Beta Industries' },
          ]}
          valueKey="id"
        />
      </FormWrapper>
    );

    expect(html.includes('rhf-company-filter')).toBe(true);
    expect(html.includes('Company')).toBe(true);
  });

  it('GlobalDropdown: renders hidden input and hides dropdown when required single company exists', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ company: '' }}>
        <GlobalDropdown
          name="company"
          type="company"
          required
          options={[{ value: '1', label: 'Acme Corp' }]}
        />
      </FormWrapper>
    );

    expect(html.includes('type="hidden"')).toBe(true);
    expect(html.includes('data-company-hidden="true"')).toBe(true);
    expect(html.includes('style="display:none"')).toBe(true);
    expect(html.includes('UniversalSearchableDropdown')).toBe(false);
  });

  it('GlobalDropdown: renders full dropdown when multiple companies exist', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ company: '' }}>
        <GlobalDropdown
          name="company"
          type="company"
          required
          options={[
            { value: '1', label: 'Acme Corp' },
            { value: '2', label: 'Beta Industries' },
          ]}
        />
      </FormWrapper>
    );

    expect(html.includes('global-dropdown-container')).toBe(true);
    expect(html.includes('Company')).toBe(true);
    expect(html.includes('data-company-hidden="true"')).toBe(false);
  });

  it('GlobalDropdown: suppresses label when showLabel={false} or label={false}', () => {
    const html = renderToStaticMarkup(
      <FormWrapper defaultValues={{ status: '' }}>
        <GlobalDropdown
          name="status"
          type="status"
          showLabel={false}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
      </FormWrapper>
    );

    expect(html.includes('form-label')).toBe(false);
    expect(html.includes('global-dropdown-container')).toBe(true);
  });
});
