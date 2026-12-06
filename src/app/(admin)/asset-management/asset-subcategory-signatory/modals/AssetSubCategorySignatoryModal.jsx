'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFTextInput,
  showToast,
  subAnchor,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { toggleEmployeeId } from '@/utils/employeeToggle';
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

/**
 * Create or Edit an Asset Sub-Category Signatory Approval Layer.
 * Loads company approvers via MetadataBuilder `?employees=true` (paginated),
 * fixing the stale unflagged `/utils/` call.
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
  const effectiveCompanyId = companyId || record?.company_id || record?.company?.id || record?.company || '';
  const effectiveSubCategoryId =
    subCategoryId ||
    record?.sub_category_id ||
    record?.sub_category?.id ||
    record?.sub_category ||
    '';

  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(assetSignatorySchema),
    defaultValues: ASSET_SIGNATORY_DEFAULTS,
  });

  const selectedIds = form.watch('signatory_employee_ids') || [];

  useEffect(() => {
    if (!show) return;
    if (record) {
      form.reset({
        level_number: record.level_number ?? '',
        name: record.name || '',
        signatory_employee_ids: extractSignatoryIds(record),
      });
    } else {
      form.reset(ASSET_SIGNATORY_DEFAULTS);
    }
  }, [show, record, form]);

  // Fetch all pages of company approvers via MetadataBuilder ?employees=true
  const loadApprovers = useCallback(async () => {
    if (!show || !effectiveCompanyId) {
      setEmployees([]);
      return;
    }
    setEmployeesLoading(true);
    try {
      const collected = [];
      let page = 1;
      let hasNext = true;
      while (hasNext && page <= 15) {
        const res = await assetSubCategorySignatoryApi.getEmployees({
          companyId: effectiveCompanyId,
          page,
        });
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
      setEmployees(collected);
    } catch (err) {
      setEmployees([]);
      showToast(err.message || 'Failed to load company employees.', 'danger');
    } finally {
      setEmployeesLoading(false);
    }
  }, [show, effectiveCompanyId]);

  useEffect(() => {
    loadApprovers();
  }, [loadApprovers]);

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

  const handleToggleEmployee = (employeeId) => {
    form.setValue(
      'signatory_employee_ids',
      toggleEmployeeId(employeeId, selectedIds),
      { shouldValidate: true }
    );
  };

  const handleSelectAll = (ids, select) => {
    const next = select
      ? Array.from(new Set([...selectedIds, ...ids]))
      : selectedIds.filter((id) => !ids.includes(id));
    form.setValue('signatory_employee_ids', next, { shouldValidate: true });
  };

  const handleValidSubmit = (values) => {
    if (!isEdit && !effectiveSubCategoryId) {
      showToast('Select a Category and Sub-Category first.', 'warning');
      return;
    }
    onSubmit?.(
      normalizeAssetSignatoryPayload(values, {
        subCategoryId: effectiveSubCategoryId,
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
        <Col md={4} {...subAnchor(guideId, 'field.level_number')}>
          <RHFTextInput
            name="level_number"
            label="Level Number"
            type="number"
            min={1}
            placeholder="e.g. 1"
            required
          />
        </Col>
        <Col md={8} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Layer Name"
            placeholder="e.g. First Layer"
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
              <SearchableCheckboxList
                label="Signatory Employees"
                required
                items={formattedEmployees}
                selectedIds={selectedIds}
                onToggle={handleToggleEmployee}
                onSelectAll={handleSelectAll}
                placeholder="Search employee by name, ID, or designation..."
                disabled={submitting}
                maxHeight="320px"
              />
            )}
          </Form.Group>
        </Col>
      </Row>
    </CrudModal>
  );
};

export default AssetSubCategorySignatoryModal;
