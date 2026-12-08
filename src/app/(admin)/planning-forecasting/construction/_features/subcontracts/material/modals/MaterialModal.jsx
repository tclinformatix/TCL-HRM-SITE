'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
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
    formState: { errors, isSubmitting },
  } = form;

  const projectVal = useWatch({ control, name: 'project' }) || '';
  const packageVal = useWatch({ control, name: 'package' }) || '';
  const workOrderVal = useWatch({ control, name: 'work_order' }) || '';
  const subcontractorVal = useWatch({ control, name: 'subcontractor' }) || '';

  const { options, fetchers, hasMoreMap, nextUrlMap } = useDependencyDropdowns(
    materialToScApi.getUtils,
    {
      company: {
        value: show ? activeCompanyId : '',
        queryParamKey: 'company_id',
      },
      project: {
        value: projectVal,
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        valueKey: 'project_code',
        labelKey: (item) => `${item.project_name} (${item.project_code})`,
      },
      package: {
        value: packageVal,
        dependsOn: 'project',
        apiKey: 'subcontractor_package',
        queryParamKey: 'project_code',
        valueKey: 'id',
        labelKey: (item) => `${item.title} (${item.package_no})`,
      },
      work_order: {
        value: workOrderVal,
        dependsOn: 'project',
        apiKey: 'work_order',
        queryParamKey: 'project_code',
        valueKey: 'id',
        labelKey: 'wo_no',
      },
      subcontractor: {
        value: subcontractorVal,
        dependsOn: 'company',
        apiKey: 'vendor',
        queryParamKey: 'company_id',
        valueKey: 'id',
        labelKey: (item) => {
          const name = item.supplier_name || item.name || '';
          const code = item.vendor_code || '';
          if (name && code) return `${name} - ${code}`;
          return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`;
        },
      },
    },
    { syncUrl: false }
  );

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
          <Form.Label>Project</Form.Label>
          <Controller
            name="project"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                hasMore={hasMoreMap.project}
                nextUrl={nextUrlMap.project}
                value={field.value || ''}
                onChange={(e) => {
                  const val = readEventValue(e);
                  field.onChange(val);
                  setValue('package', '');
                  setValue('work_order', '');
                }}
                placeholder="Select Project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
                isInvalid={Boolean(errors.project)}
              />
            )}
          />
          {errors.project?.message && (
            <div className="invalid-feedback d-block">{errors.project.message}</div>
          )}
        </Col>
        <Col md={6}>
          <Form.Label>Package</Form.Label>
          <Controller
            name="package"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.package || []}
                fetchOptions={fetchers.package}
                hasMore={hasMoreMap.package}
                nextUrl={nextUrlMap.package}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Package"
                disabled={!projectVal}
                showIcon={false}
                valueKey="value"
                labelKey="label"
                isInvalid={Boolean(errors.package)}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Work Order</Form.Label>
          <Controller
            name="work_order"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.work_order || []}
                fetchOptions={fetchers.work_order}
                hasMore={hasMoreMap.work_order}
                nextUrl={nextUrlMap.work_order}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Work Order"
                disabled={!projectVal}
                showIcon={false}
                valueKey="value"
                labelKey="label"
                isInvalid={Boolean(errors.work_order)}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Subcontractor</Form.Label>
          <Controller
            name="subcontractor"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.subcontractor || []}
                fetchOptions={fetchers.subcontractor}
                hasMore={hasMoreMap.subcontractor}
                nextUrl={nextUrlMap.subcontractor}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Subcontractor"
                showIcon={false}
                valueKey="value"
                labelKey="label"
                isInvalid={Boolean(errors.subcontractor)}
              />
            )}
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
