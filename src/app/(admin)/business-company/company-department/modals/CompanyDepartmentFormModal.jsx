'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFDropdown,
  RHFTextarea,
  zodResolver,
  subAnchor,
  useDropdownSource,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';

import { companyDepartmentApi } from '../utils/companyDepartmentApi';
import {
  companyDepartmentSchema,
  editCompanyDepartmentSchema,
  buildCompanyDepartmentPayload,
} from '../schemas/departmentSchema';

export default function CompanyDepartmentFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  submitting = false,
  guideId,
}) {
  const schema = isEdit ? editCompanyDepartmentSchema : companyDepartmentSchema;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      name: '',
      department_id_prefix: '0',
      location: '',
      parent_department: '',
      department_type: [],
      description: '',
    },
  });

  const { reset, watch, setValue, control } = form;
  const watchedCompany = watch('company');

  const { options: rawParentOptions, isLoading: parentsLoading } = useDropdownSource(
    'parent_department',
    {
      utilsApi: companyDepartmentApi.getUtils,
      companyId: watchedCompany,
      enabled: show && Boolean(watchedCompany),
    }
  );

  const parentDeptOptions = useMemo(() => {
    return (rawParentOptions || []).filter(
      (opt) => !isEdit || !record?.id || String(opt.value) !== String(record.id)
    );
  }, [rawParentOptions, isEdit, record?.id]);

  const { options: rawDeptTypes, isLoading: typesLoading } = useDropdownSource('department_type', {
    utilsApi: companyDepartmentApi.getUtils,
    companyId: watchedCompany,
    enabled: show && Boolean(watchedCompany),
  });

  const departmentTypeItems = useMemo(
    () =>
      (rawDeptTypes || []).map((t) => ({
        id: t.value,
        name: t.label,
        description: t.raw?.description || '',
      })),
    [rawDeptTypes]
  );

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      const typeIds = Array.isArray(record.department_type)
        ? record.department_type.map((t) => Number(typeof t === 'object' ? t.id : t))
        : [];
      reset({
        company: record.company ? String(record.company) : '',
        name: record.name || '',
        department_id_prefix:
          record.department_id_prefix !== undefined && record.department_id_prefix !== null
            ? String(record.department_id_prefix)
            : '0',
        location: record.location ? String(record.location) : '',
        parent_department: record.parent_department ? String(record.parent_department) : '',
        department_type: typeIds,
        description: record.description || '',
      });
    } else {
      reset({
        company: defaultCompany ? String(defaultCompany) : '',
        name: '',
        department_id_prefix: '0',
        location: '',
        parent_department: '',
        department_type: [],
        description: '',
      });
    }
  }, [show, isEdit, record, defaultCompany, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildCompanyDepartmentPayload(values);
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Department: ${record?.name || ''}` : 'Create Company Department'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Department'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.company')}>
          <Row>
            <RHFCompanyField
              name="company"
              label="Affiliated Company"
              utilsApi={companyDepartmentApi.getUtils}
              isEdit={isEdit}
              record={record}
              required
              colProps={{ md: 12 }}
              onValueChange={() => {
                setValue('location', '');
                setValue('parent_department', '');
                setValue('department_type', []);
              }}
            />
          </Row>
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Department Name"
            placeholder="e.g. Software Engineering"
            maxLength={100}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.department_id_prefix')}>
          <RHFTextInput
            name="department_id_prefix"
            label="Department ID Prefix"
            placeholder="e.g. 101 or 0"
            className="font-monospace"
            required
            helperText="Numeric prefix used for generating Employee IDs."
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.location')}>
          <RHFDropdown
            name="location"
            label="Location"
            type="location"
            companyId={watchedCompany}
            utilsApi={companyDepartmentApi.getUtils}
            placeholder="Select Location (Optional)"
            isClearable
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.parent_department')}>
          <RHFDropdown
            name="parent_department"
            label="Parent Department"
            options={parentDeptOptions}
            isLoading={parentsLoading}
            placeholder="Select Parent Department (Optional)"
            isClearable
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.department_type')}>
          <Controller
            name="department_type"
            control={control}
            render={({ field, fieldState }) => {
              const selectedIds = Array.isArray(field.value) ? field.value.map(String) : [];
              return (
                <>
                  <SearchableCheckboxList
                    label="Department Types"
                    required={true}
                    items={departmentTypeItems}
                    selectedIds={selectedIds}
                    onToggle={(id) => {
                      const numId = Number(id);
                      const curr = Array.isArray(field.value) ? field.value.map(Number) : [];
                      field.onChange(
                        curr.includes(numId)
                          ? curr.filter((x) => x !== numId)
                          : [...curr, numId]
                      );
                    }}
                    onSelectAll={(ids, select) => {
                      const nums = ids.map(Number);
                      const curr = Array.isArray(field.value) ? field.value.map(Number) : [];
                      field.onChange(
                        select
                          ? Array.from(new Set([...curr, ...nums]))
                          : curr.filter((x) => !nums.includes(x))
                      );
                    }}
                    placeholder="Search department types..."
                    emptyText={typesLoading ? 'Loading types...' : 'No department types available.'}
                    showIdBadge={false}
                    dropdown={true}
                    disabled={submitting || !watchedCompany}
                  />
                  {fieldState.error?.message && (
                    <small className="text-danger d-block mt-1">{fieldState.error.message}</small>
                  )}
                </>
              );
            }}
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description / Notes"
            rows={3}
            placeholder="Enter department responsibilities, purpose, or organizational notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
