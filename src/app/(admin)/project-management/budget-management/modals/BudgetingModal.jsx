'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { budgetApi } from '../utils/budgetApi';
import {
  budgetCreateSchema,
  budgetEditSchema,
  BUDGET_DEFAULT_VALUES,
  normalizeBudgetPayload,
} from '../config/form.config';

export default function BudgetingModal({
  show,
  mode = 'create',
  record = null,
  item = null,
  company = '',
  companyId = '',
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const activeRecord = record || item;
  const isEdit = mode === 'edit' || Boolean(activeRecord);
  const propCompany = company || companyId || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? budgetEditSchema : budgetCreateSchema),
    defaultValues: { ...BUDGET_DEFAULT_VALUES, _company: propCompany },
  });

  const { reset, watch, setValue, getValues } = form;
  const watchedCompany = watch('_company');
  const activeCompany = propCompany || watchedCompany || '';
  const watchedProject = watch('project');
  const watchedBoqHeader = watch('boq_header');

  const autoFilledTitleRef = useRef('');

  useEffect(() => {
    if (!show) return;
    autoFilledTitleRef.current = '';

    if (isEdit && activeRecord) {
      reset({
        project: activeRecord.boq_header_project_code || '',
        boq_header: activeRecord.boq_header_pk ? String(activeRecord.boq_header_pk) : '',
        boq_header_line: '',
        title: activeRecord.title || '',
        vat:
          activeRecord.vat !== undefined && activeRecord.vat !== null
            ? String(activeRecord.vat)
            : '0',
      });
    } else {
      reset({ ...BUDGET_DEFAULT_VALUES, _company: propCompany });
    }
  }, [show, isEdit, activeRecord, propCompany, reset]);

  const clearAutoTitle = () => {
    const currentTitle = getValues('title');
    if (!currentTitle || currentTitle === autoFilledTitleRef.current) {
      setValue('title', '', { shouldValidate: false });
    }
    autoFilledTitleRef.current = '';
  };

  const handleBoqItemSelect = (_val, opt) => {
    const raw = opt?.raw;
    const itemTitle = raw?.item_name || raw?.code || opt?.label || '';
    const currentTitle = getValues('title');
    if (!currentTitle || currentTitle === autoFilledTitleRef.current) {
      setValue('title', itemTitle, { shouldValidate: Boolean(itemTitle) });
    }
    autoFilledTitleRef.current = itemTitle;
  };

  const handleFormSubmit = (values) => {
    return onSubmit?.(normalizeBudgetPayload(values, isEdit ? 'edit' : 'create'), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Budgeting Header' : 'Create Budgeting Header'}
      icon={isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Budgeting Header'}
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !propCompany && (
          <RHFCompanyField
            name="_company"
            utilsApi={budgetApi.getUtils}
            resetFieldsOnChange={['project', 'boq_header', 'boq_header_line']}
            required
          />
        )}
        {/* Project */}
        <Col md={6}>
          {isEdit ? (
            <Form.Group>
              <Form.Label>
                Project <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={activeRecord?.boq_header_project_code || '—'} disabled />
              <Form.Text className="text-muted">
                Project cannot be changed after creation.
              </Form.Text>
            </Form.Group>
          ) : (
            <RHFDropdown
              name="project"
              type="erp_pm_projects_paged"
              label="Project"
              required
              utilsApi={budgetApi.getUtils}
              companyId={activeCompany}
              resetFieldsOnChange={['boq_header', 'boq_header_line']}
              onValueChange={clearAutoTitle}
            />
          )}
        </Col>

        {/* BOQ Header */}
        <Col md={6}>
          {isEdit ? (
            <Form.Group>
              <Form.Label>
                BOQ Header <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={activeRecord?.boq_header_code || '—'} disabled />
              <Form.Text className="text-muted">
                BOQ header cannot be changed after creation.
              </Form.Text>
            </Form.Group>
          ) : (
            <RHFDropdown
              name="boq_header"
              type="erp_budget_boq_header"
              label="BOQ Header"
              required
              utilsApi={budgetApi.getUtils}
              companyId={activeCompany}
              dependencies={{ project_code: watchedProject }}
              disabled={!watchedProject}
              disabledPlaceholder="Select project first"
              resetFieldsOnChange={['boq_header_line']}
              onValueChange={clearAutoTitle}
            />
          )}
        </Col>

        {/* BOQ Item (create only) */}
        {!isEdit && (
          <Col md={6}>
            <RHFDropdown
              name="boq_header_line"
              type="erp_budget_boq_header_item"
              label="BOQ Item"
              required
              utilsApi={budgetApi.getUtils}
              companyId={activeCompany}
              dependencies={{ boq_header_pk: watchedBoqHeader }}
              disabled={!watchedBoqHeader}
              disabledPlaceholder="Select BOQ header first"
              onValueChange={handleBoqItemSelect}
            />
          </Col>
        )}

        {/* Title */}
        <Col md={6}>
          <RHFTextInput
            name="title"
            label="Title"
            required
            placeholder="e.g. Phase 1 Budget"
          />
        </Col>

        {/* VAT (%) */}
        <Col md={6}>
          <RHFNumberInput
            name="vat"
            label="VAT (%)"
            min={0}
            max={100}
            step="any"
            placeholder="e.g. 15"
          />
        </Col>
      </Row>

      <Alert variant="info" className="mb-0 mt-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
        <small>
          <strong>Note:</strong> The budgeting header code is auto-generated by the system.
          {isEdit && ' Project and BOQ header cannot be changed after creation.'}
        </small>
      </Alert>
    </CrudModal>
  );
}
