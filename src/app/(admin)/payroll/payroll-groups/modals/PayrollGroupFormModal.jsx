'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFSwitch,
  RHFTextInput,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';

import { GroupConflictError, payrollGroupApi } from '../utils/payrollGroupApi';
import {
  PAYROLL_GROUP_DEFAULT_VALUES,
  payrollGroupSchema,
} from '../schemas/payrollGroupSchema';
import { toPickerItems } from '../utils/pickerItems';

const EMPTY_ARRAY = [];

/**
 * Create or edit a payroll group and its members.
 * Preserves HTTP 409 two-step confirmation when selected employees belong to another group.
 */
export default function PayrollGroupFormModal({
  show,
  onHide,
  onSaved,
  record = null,
  companies = EMPTY_ARRAY,
  preselectedCompany = '',
}) {
  const isEdit = Boolean(record?.id);
  const [conflicts, setConflicts] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [initializedRecordId, setInitializedRecordId] = useState(null);

  const form = useForm({
    resolver: zodResolver(payrollGroupSchema),
    defaultValues: PAYROLL_GROUP_DEFAULT_VALUES,
  });

  const {
    control,
    watch,
    setValue,
    getValues,
    getFieldState,
    reset,
    handleSubmit,
    setError,
  } = form;

  const firstCompanyId = companies[0]?.id != null ? String(companies[0].id) : '';
  const firstCompanyIdRef = useRef(firstCompanyId);
  firstCompanyIdRef.current = firstCompanyId;

  const selectedCompany = watch('company');
  const selectedEmployeeIds = watch('employee_ids') || [];

  const {
    data: groupDetail,
    isLoading: loadingRecord,
    isFetching: fetchingRecord,
    isSuccess: recordLoaded,
    isError: recordError,
    error: recordLoadError,
  } = useQuery({
    queryKey: ['payroll-group-detail', record?.id],
    queryFn: () => payrollGroupApi.getById(record.id),
    enabled: Boolean(show && isEdit && record?.id),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  const {
    data: employees = [],
    isLoading: loadingEmployees,
    isFetching: fetchingEmployees,
    isError: employeesError,
    error: employeesLoadError,
    refetch: refetchEmployees,
  } = useQuery({
    queryKey: ['payroll-group-employees', selectedCompany],
    queryFn: async () => {
      const rows = await payrollGroupApi.employees(selectedCompany);
      return Array.isArray(rows) ? rows : [];
    },
    enabled: Boolean(show && selectedCompany && !(isEdit && recordError)),
  });

  useEffect(() => {
    setConflicts([]);
    setInitializedRecordId(null);
    if (!show) return;
    if (isEdit) {
      reset(PAYROLL_GROUP_DEFAULT_VALUES);
    } else {
      reset({
        ...PAYROLL_GROUP_DEFAULT_VALUES,
        company: String(preselectedCompany || firstCompanyIdRef.current || ''),
      });
    }
  }, [show, isEdit, record?.id, preselectedCompany, reset]);

  useEffect(() => {
    if (!show || isEdit || !firstCompanyId) return;
    if (!getValues('company') && !getFieldState('company').isDirty) {
      setValue('company', firstCompanyId, { shouldDirty: false });
    }
  }, [show, isEdit, firstCompanyId, getValues, getFieldState, setValue]);

  useEffect(() => {
    if (!show || !isEdit || !record?.id) return;
    if (fetchingRecord || recordError || !recordLoaded || !groupDetail) return;
    if (String(groupDetail.id) !== String(record.id)) return;
    if (initializedRecordId === record.id) return;
    reset({
      company: String(groupDetail.company || preselectedCompany || ''),
      name: groupDetail.name || '',
      description: groupDetail.description || '',
      is_active: Boolean(groupDetail.is_active),
      employee_ids: (groupDetail.members || []).map((m) => String(m.id)),
    });
    setInitializedRecordId(record.id);
  }, [
    show,
    isEdit,
    record?.id,
    fetchingRecord,
    recordError,
    recordLoaded,
    groupDetail,
    preselectedCompany,
    initializedRecordId,
    reset,
  ]);

  const editBlocked =
    isEdit && (loadingRecord || fetchingRecord || recordError || initializedRecordId !== record?.id);

  const items = useMemo(() => toPickerItems(employees, record?.id), [employees, record?.id]);

  const handleToggleEmployee = (id) => {
    setConflicts([]);
    const key = String(id);
    const next = selectedEmployeeIds.includes(key)
      ? selectedEmployeeIds.filter((x) => x !== key)
      : [...selectedEmployeeIds, key];
    setValue('employee_ids', next, { shouldDirty: true });
  };

  const handleSelectAllEmployees = (ids, select) => {
    setConflicts([]);
    const next = new Set(selectedEmployeeIds);
    ids.forEach((id) => (select ? next.add(String(id)) : next.delete(String(id))));
    setValue('employee_ids', Array.from(next), { shouldDirty: true });
  };

  const handleFormSubmit = handleSubmit(async (values) => {
    if (editBlocked) return;
    setSubmitting(true);
    const payload = { ...values, move_existing: conflicts.length > 0 };
    try {
      const saved = isEdit
        ? await payrollGroupApi.update(record.id, payload)
        : await payrollGroupApi.create(payload);
      showToast(`Group "${saved?.name || values.name}" saved.`, 'success');
      setConflicts([]);
      onSaved?.(saved);
    } catch (err) {
      if (err instanceof GroupConflictError) {
        setConflicts(err.conflicts);
      } else {
        const mapped = applyServerErrors(err, setError);
        if (!mapped) {
          let message = err?.message;
          try {
            message = JSON.parse(err.message).error || message;
          } catch (_) {
            // plain text error
          }
          showToast(message || 'Failed to save the group.', 'danger');
        }
      }
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Payroll Group' : 'Create Payroll Group'}
      size="lg"
      onSubmit={handleFormSubmit}
      submitLabel={
        conflicts.length
          ? `Move ${conflicts.length} & Save`
          : isEdit
          ? 'Save Group'
          : 'Create Group'
      }
      submitIcon={
        conflicts.length ? 'solar:transfer-horizontal-broken' : 'solar:check-circle-broken'
      }
      submitVariant={conflicts.length ? 'warning' : 'primary'}
      submitting={submitting}
      submitDisabled={editBlocked}
      loading={loadingRecord || (isEdit && fetchingRecord && initializedRecordId !== record?.id)}
    >
      {isEdit && recordError ? (
        <Alert variant="danger" className="mb-0 fs-13">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
          {recordLoadError?.message ||
            'Failed to load payroll group details. Please close this dialog and try again.'}
        </Alert>
      ) : (
        <Row className="g-3">
        {!isEdit && (
          <Col md={12}>
            <RHFCompanyField
              control={control}
              name="company"
              options={companies}
              required
              onCompanyChange={() => {
                setConflicts([]);
                setValue('employee_ids', []);
              }}
            />
          </Col>
        )}

        <Col md={8}>
          <RHFTextInput
            control={control}
            name="name"
            label="Group Name"
            placeholder="e.g. Operators, Drivers"
            maxLength={100}
            required
          />
        </Col>

        <Col md={4} className="d-flex align-items-end pb-1">
          <RHFSwitch
            control={control}
            name="is_active"
            id="payroll-group-active-switch"
            label={watch('is_active') ? 'Active' : 'Inactive'}
          />
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={control}
            name="description"
            label="Description"
            as="textarea"
            rows={2}
            placeholder="Optional"
          />
        </Col>

        <Col md={12}>
          {selectedCompany && employeesError ? (
            <Alert
              variant="danger"
              className="d-flex align-items-center justify-content-between gap-2 mb-2 fs-13"
            >
              <span>
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                {employeesLoadError?.message ||
                  'Failed to load employees for this company.'}
              </span>
              <AppButton
                type="button"
                variant="outline-danger"
                size="sm"
                loading={fetchingEmployees}
                onClick={() => refetchEmployees()}
              >
                Retry
              </AppButton>
            </Alert>
          ) : (
            <SearchableCheckboxList
              label={`Employees (${selectedEmployeeIds.length} selected)`}
              items={items}
              selectedIds={selectedEmployeeIds}
              onToggle={handleToggleEmployee}
              onSelectAll={handleSelectAllEmployees}
              placeholder="Search by name, ID, location…"
              emptyText={selectedCompany ? 'No active employees found.' : 'Pick a company first.'}
              loading={loadingEmployees}
              maxHeight="300px"
              dropdown={false}
              showIdBadge
              disabled={!selectedCompany}
            />
          )}
          <Form.Text className="text-muted fs-11">
            Groups only narrow the payroll records sheet and disbursement lists. They never change
            calculations, vouchers or reports. An employee can be in one group at a time.
          </Form.Text>
        </Col>

        {conflicts.length > 0 && (
          <Col md={12}>
            <Alert variant="warning" className="mb-0 fs-13">
              <div className="fw-semibold mb-1">
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                {conflicts.length} employee{conflicts.length > 1 ? 's are' : ' is'} already in
                another group
              </div>
              <ul className="mb-1 ps-3">
                {conflicts.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    {c.name} ({c.employee_id}) — {c.group}
                  </li>
                ))}
                {conflicts.length > 8 && <li>and {conflicts.length - 8} more</li>}
              </ul>
              Saving again moves them to this group.
            </Alert>
          </Col>
        )}
        </Row>
      )}
    </CrudModal>
  );
}
