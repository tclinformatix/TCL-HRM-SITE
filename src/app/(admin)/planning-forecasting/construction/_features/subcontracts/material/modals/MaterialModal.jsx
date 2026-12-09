'use client';

import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  handleFormError,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import { materialToScApi } from '../../../../utils/constructionApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

const nonNegativeOptNum = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()))
  .refine(
    (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0),
    'Must be a non-negative number.'
  );

export const materialIssueSchema = z.object({
  project: optStr,
  package: optStr,
  work_order: optStr,
  subcontractor: optStr,
  material_issue_ref: optStr,
  item_ref: optStr,
  issued_qty: nonNegativeOptNum,
  issue_value: nonNegativeOptNum,
  issue_date: optStr,
});

const getEmptyDefaults = () => ({
  project: '',
  package: '',
  work_order: '',
  subcontractor: '',
  material_issue_ref: '',
  item_ref: '',
  issued_qty: '',
  issue_value: '',
  issue_date: todayDhaka(),
});

const resolveRecordValues = (record) => {
  let resolvedProject = '';
  if (record.package && typeof record.package === 'object') {
    resolvedProject = record.package.project_code || record.package.project || '';
  } else if (record.work_order && typeof record.work_order === 'object') {
    resolvedProject = record.work_order.project_code || record.work_order.project || '';
  }
  return {
    project: resolvedProject,
    package: record.package?.id || (typeof record.package === 'string' ? record.package : ''),
    work_order: record.work_order?.id || (typeof record.work_order === 'string' ? record.work_order : ''),
    subcontractor:
      record.subcontractor?.id || (typeof record.subcontractor === 'string' ? record.subcontractor : ''),
    material_issue_ref: record.material_issue_ref || '',
    item_ref: record.item_ref || '',
    issued_qty: record.issued_qty != null ? ceilTo3Decimals(record.issued_qty).toFixed(3) : '',
    issue_value: record.issue_value != null ? ceilTo3Decimals(record.issue_value).toFixed(3) : '',
    issue_date: record.issue_date || '',
  };
};

const MaterialModal = ({ show = false, onHide = () => {}, record = null, onSaved }) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const isEdit = Boolean(record?.id);
  const activeCompanyId = record?.company || scopeCompanyId || '';

  const form = useForm({
    resolver: zodResolver(materialIssueSchema),
    defaultValues: getEmptyDefaults(),
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const projectVal = useWatch({ control, name: 'project' }) || '';
  const modalCompanyId = show ? activeCompanyId : '';

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;
    reset(record?.id ? resolveRecordValues(record) : getEmptyDefaults());
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    if (!isEdit && !activeCompanyId) {
      showToast('Company context is missing.', 'warning');
      return;
    }
    const basePayload = {
      package: data.package || null,
      work_order: data.work_order || null,
      subcontractor: data.subcontractor || null,
      material_issue_ref: data.material_issue_ref || null,
      item_ref: data.item_ref || null,
      issued_qty: data.issued_qty ? ceilTo3Decimals(data.issued_qty).toFixed(3) : '0.000',
      issue_value: data.issue_value ? ceilTo3Decimals(data.issue_value).toFixed(3) : '0.000',
      issue_date: data.issue_date || null,
    };

    try {
      if (isEdit) {
        await materialToScApi.update(record.id, basePayload);
        showToast('Material issue updated successfully.', 'success');
      } else {
        await materialToScApi.create({
          company: activeCompanyId,
          ...basePayload,
        });
        showToast('Material issue recorded successfully.', 'success');
      }
      onSaved?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: isEdit ? 'Failed to update material issue.' : 'Failed to record material issue.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Material Issue to Subcontractor' : 'Issue Material to Subcontractor'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Update' : 'Record'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDropdown
            name="project"
            type="construction_mat_project"
            label="Project"
            utilsApi={materialToScApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            placeholder="Select Project"
            showIcon={false}
            onValueChange={() => {
              setValue('package', '');
              setValue('work_order', '');
            }}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="package"
            type="construction_mat_package"
            label="Package"
            utilsApi={materialToScApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="subcontractor_package"
            dependencies={{ project_code: projectVal }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(item) => `${item.title} (${item.package_no})`}
            placeholder="Select Package"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="work_order"
            type="construction_mat_work_order"
            label="Work Order"
            utilsApi={materialToScApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="work_order"
            dependencies={{ project_code: projectVal }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey="wo_no"
            placeholder="Select Work Order"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="subcontractor"
            type="construction_mat_vendor"
            label="Subcontractor"
            utilsApi={materialToScApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="vendor"
            valueKey="id"
            labelKey={(item) => {
              const name = item.supplier_name || item.name || '';
              const code = item.vendor_code || '';
              if (name && code) return `${name} - ${code}`;
              return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`;
            }}
            placeholder="Select Subcontractor"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="item_ref"
            label="Item Ref / Name"
            placeholder="e.g. Cement OPC, Rebar 16mm"
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="material_issue_ref"
            label="Material Issue Ref"
            placeholder="e.g. MI-2026-001"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="issued_qty" label="Issued Qty" step="0.001" placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="issue_value" label="Issue Value" step="0.001" placeholder="0.000" />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="issue_date" label="Issue Date" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default MaterialModal;
