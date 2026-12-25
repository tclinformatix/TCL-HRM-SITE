'use client';

import { useEffect, useMemo } from 'react';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCompanyField,
  RHFSearchableCheckboxList,
  RHFTextInput,
  showToast,
  subAnchor,
  zodResolver,
} from '@/core';
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi';
import {
  ASSET_SIGNATORY_DEFAULTS,
  assetSignatorySchema,
  normalizeAssetSignatoryPayload,
} from '../config/form.config';

const extractSignatoryIds = (record) => {
  const list = record?.signatories || record?.signatory_details || record?.employees || [];
  return Array.isArray(list)
    ? list
        .map((item) => String(item?.employee_id || item?.id || item?.pk || ''))
        .filter(Boolean)
    : [];
};

async function fetchAllApprovers(companyId) {
  const collected = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= 15) {
    const res = await assetSubCategorySignatoryApi.getEmployees({ companyId, page });
    const block = res?.employees;
    const rows = Array.isArray(block?.results)
      ? block.results
      : Array.isArray(block)
      ? block
      : [];
    collected.push(...rows);
    hasNext = Boolean(block?.next);
    page += 1;
  }
  return collected;
}

/**
 * Create or Edit an Asset Sub-Category Signatory Approval Layer.
 * Uses autonomous RHFCompanyField, TanStack Query over MetadataBuilder ?employees=true,
 * and @/core RHFSearchableCheckboxList.
 */
const AssetSubCategorySignatoryModal = ({
  show = false,
  onHide,
  record = null,
  companyId = '',
  subCategoryId = '',
  excludedEmployeeIds = new Set(),
  onSubmit,
  submitting = false,
  guideId,
}) => {
  const isEdit = Boolean(record?.id);
  const effectiveSubCategoryId =
    subCategoryId ||
    record?.sub_category_id ||
    record?.sub_category?.id ||
    record?.sub_category ||
    '';

  const form = useForm({
    resolver: zodResolver(assetSignatorySchema),
    defaultValues: ASSET_SIGNATORY_DEFAULTS,
  });

  const watchedCompany = form.watch('company');
  const selectedIds = form.watch('signatory_employee_ids') || [];
  const effectiveCompanyId =
    watchedCompany ||
    record?.company_id ||
    record?.company?.id ||
    record?.company ||
    companyId ||
    '';

  useEffect(() => {
    if (!show) return;
    if (record) {
      form.reset({
        company: String(record.company_id || record.company?.id || record.company || companyId || ''),
        level_number: record.level_number ?? '',
        name: record.name || '',
        signatory_employee_ids: extractSignatoryIds(record),
      });
    } else {
      form.reset({
        ...ASSET_SIGNATORY_DEFAULTS,
        company: String(companyId || ''),
      });
    }
  }, [show, record, companyId, form]);

  const { data: employees = [], isLoading: employeesLoading } = useQuery({
    queryKey: ['asset-signatory-approvers', effectiveCompanyId],
    queryFn: () => fetchAllApprovers(effectiveCompanyId),
    enabled: Boolean(show && effectiveCompanyId),
    staleTime: 60 * 1000,
  });

  const formattedEmployees = useMemo(
    () =>
      employees
        .filter((emp) => {
          const empId = String(emp.employee_id);
          return !excludedEmployeeIds.has(empId) || selectedIds.includes(empId);
        })
        .map((emp) => ({
          id: String(emp.employee_id),
          name: emp.employee_full_name,
          subtitle: emp.employee_designation?.title || emp.employee_designation_title || '',
        })),
    [employees, excludedEmployeeIds, selectedIds]
  );

  const handleValidSubmit = (values) => {
    if (!isEdit && !effectiveSubCategoryId) {
      showToast('Select a Category and Sub-Category first.', 'warning');
      return;
    }
    onSubmit?.(
      normalizeAssetSignatoryPayload(values, {
        subCategoryId: effectiveSubCategoryId,
        isEdit,
      }),
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        isEdit
          ? 'Edit Asset Sub-Category Signatory Layer'
          : 'Create Asset Sub-Category Signatory Layer'
      }
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitDisabled={employeesLoading || (!isEdit && !effectiveSubCategoryId)}
      submitLabel={isEdit ? 'Save Changes' : 'Create Layer'}
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={12}
          isEdit={isEdit}
          record={record}
          utilsApi={assetSubCategorySignatoryApi.getUtils}
          resetFieldsOnChange={['signatory_employee_ids']}
        />

        <Col md={4} {...subAnchor(guideId, 'field.level_number')}>
          <RHFTextInput
            name="level_number"
            label="Level Number"
            type="number"
            min={1}
            placeholder="e.g. 1"
            disabled={isEdit || submitting}
            helperText={isEdit ? 'Level number cannot be changed after creation.' : undefined}
            required
          />
        </Col>
        <Col md={8} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Layer Name"
            placeholder="e.g. First Layer"
            disabled={submitting}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.signatory_employee_ids')}>
          <Form.Group>
            {employeesLoading ? (
              <div className="d-flex align-items-center text-muted p-3 bg-light rounded border">
                <Spinner animation="border" size="sm" className="me-2" />
                Loading company employees...
              </div>
            ) : (
              <RHFSearchableCheckboxList
                name="signatory_employee_ids"
                label="Signatory Employees"
                options={formattedEmployees}
                valueKey="id"
                labelKey="name"
                subLabelKey="subtitle"
                placeholder="Search employee by name, ID, or designation..."
                disabled={submitting}
                maxHeight={320}
                required
              />
            )}
          </Form.Group>
        </Col>
      </Row>
    </CrudModal>
  );
};

export default AssetSubCategorySignatoryModal;
