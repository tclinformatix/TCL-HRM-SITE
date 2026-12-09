'use client';

import React, { useEffect, useMemo } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFDropdown,
  RHFMultiSelectDropdown,
  RHFNumberInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import {
  payrollSignatorySchema,
  toPayrollSignatoryPayload,
} from '../schemas/payrollSignatorySchema';
import { payrollSignatoryApi } from '../utils/payrollSignatoryApi';

export default function SignatoryLayerFormModal({
  show,
  onHide,
  mode = 'create',
  layer = null,
  companies = [],
  allLayers = [],
  onSubmit,
  submitting = false,
}) {
  const isEdit = mode === 'edit' && Boolean(layer?.id);

  const form = useForm({
    resolver: zodResolver(payrollSignatorySchema),
    defaultValues: {
      company: '',
      signatory_layer: '',
      employee_ids: [],
    },
  });

  const { control, reset, watch, setValue } = form;
  const selectedCompany = watch('company');

  useEffect(() => {
    if (!show) return;
    if (isEdit && layer) {
      reset({
        company: layer.company != null ? String(layer.company) : '',
        signatory_layer: layer.signatory_layer != null ? String(layer.signatory_layer) : '',
        employee_ids: Array.isArray(layer.signatory) ? layer.signatory.map(String) : [],
      });
    } else {
      reset({
        company: '',
        signatory_layer: '',
        employee_ids: [],
      });
    }
  }, [show, isEdit, layer, reset]);

  const companyOptions = useMemo(
    () =>
      companies.map((c) => ({
        value: String(c.id),
        label: c.name || c.company_name || `Company #${c.id}`,
      })),
    [companies]
  );

  const { data: companyEmployees = [], isLoading: loadingEmployees } = useQuery({
    queryKey: ['payroll-signatory', 'company-employees', selectedCompany],
    queryFn: () => payrollSignatoryApi.getCompanyEmployees(selectedCompany),
    enabled: Boolean(show && selectedCompany),
    staleTime: 60 * 1000,
  });

  // Employees already assigned to ANOTHER signatory layer for the same company
  const assignedElsewhere = useMemo(() => {
    if (!selectedCompany) return new Set();
    const ids = new Set();
    for (const item of allLayers) {
      if (String(item.company) !== String(selectedCompany)) continue;
      if (isEdit && layer && String(item.id) === String(layer.id)) continue;
      for (const empId of item.signatory || []) {
        ids.add(String(empId));
      }
    }
    return ids;
  }, [allLayers, selectedCompany, isEdit, layer]);

  const employeeLookup = useMemo(() => {
    const map = new Map();
    for (const emp of companyEmployees) {
      if (emp?.employee_id != null) {
        map.set(String(emp.employee_id), emp.employee_id);
      }
    }
    return map;
  }, [companyEmployees]);

  const employeeItems = useMemo(() => {
    const currentSet = new Set(
      isEdit && Array.isArray(layer?.signatory) ? layer.signatory.map(String) : []
    );
    const items = companyEmployees
      .filter((emp) => {
        const key = String(emp.employee_id);
        return !assignedElsewhere.has(key) || currentSet.has(key);
      })
      .map((emp) => ({
        id: String(emp.employee_id),
        name: emp.employee_full_name || String(emp.employee_id),
        subtitle: `ID: ${emp.employee_id} • ${emp.employee_designation_name || 'No Designation'}`,
      }));

    // Keep current layer's pre-selected employees prioritized at top
    const selectedFirst = items.filter((it) => currentSet.has(it.id));
    const rest = items.filter((it) => !currentSet.has(it.id));
    return [...selectedFirst, ...rest];
  }, [companyEmployees, assignedElsewhere, isEdit, layer]);

  const initialSelectedItems = useMemo(() => {
    if (!isEdit || !Array.isArray(layer?.signatory_details)) return [];
    return layer.signatory_details.map((emp) => ({
      id: String(emp.employee_id),
      name: emp.name || String(emp.employee_id),
      subtitle: `ID: ${emp.employee_id}`,
    }));
  }, [isEdit, layer]);

  const handleValidSubmit = async (values) => {
    try {
      const payload = toPayrollSignatoryPayload(values, employeeLookup);
      await onSubmit(payload);
    } catch (err) {
      handleFormError(err, form.setError);
      showToast(err?.message || 'Failed to save signatory layer.', 'danger');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Signatory Layer' : 'Create Signatory Layer'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Update Layer' : 'Create Layer'}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDropdown
            name="company"
            control={control}
            label="Company"
            required
            options={companyOptions}
            placeholder="Select Company"
            disabled={isEdit || submitting}
            onValueChange={() => {
              setValue('employee_ids', [], { shouldValidate: false });
            }}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="signatory_layer"
            control={control}
            label="Signatory Layer"
            required
            min={1}
            step={1}
            placeholder="Enter layer number (e.g., 1, 2, 3)"
            disabled={submitting || !selectedCompany}
            helperText="Lower numbers are processed first (sequential approval)."
          />
        </Col>
        <Col md={12}>
          {!selectedCompany && (
            <Alert variant="info" className="py-2 small mb-2">
              Please select a company first to see available employees.
            </Alert>
          )}
          <RHFMultiSelectDropdown
            name="employee_ids"
            control={control}
            label="Select Employees"
            required
            items={employeeItems}
            initialSelectedItems={initialSelectedItems}
            loading={loadingEmployees}
            disabled={!selectedCompany || submitting}
            placeholder={
              selectedCompany
                ? 'Search and select signatory employees...'
                : 'Select a company first'
            }
            searchPlaceholder="Search employees by name or ID..."
            emptyText="No available employees found for selected company."
            helperText="Employees already assigned to another signatory layer for this company are excluded."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
