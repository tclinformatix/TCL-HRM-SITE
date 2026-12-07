'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { boqApi } from '../utils/boqApi';
import {
  boqCreateSchema,
  boqEditSchema,
  BOQ_DEFAULT_VALUES,
  normalizeBoqPayload,
} from '../config/form.config';

export default function BoqModal({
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
    resolver: zodResolver(isEdit ? boqEditSchema : boqCreateSchema),
    defaultValues: { ...BOQ_DEFAULT_VALUES, _company: propCompany },
  });

  const { reset, watch, setValue, getValues } = form;
  const watchedCompany = watch('_company');
  const activeCompany = propCompany || watchedCompany || '';
  const watchedProject = watch('project');

  // Preserve auto-filling the BOQ title from the selected Project Work
  // unless the user has manually edited the title.
  const autoFilledTitleRef = useRef('');

  useEffect(() => {
    if (!show) return;
    autoFilledTitleRef.current = '';

    if (isEdit && activeRecord) {
      reset({
        project: activeRecord.project?.project_code || activeRecord.project_code || '',
        project_work: activeRecord.project_work?.project_work_id || activeRecord.project_work_id || '',
        title: activeRecord.title || '',
        status: activeRecord.status || 'draft',
      });
    } else {
      reset({ ...BOQ_DEFAULT_VALUES, _company: propCompany });
    }
  }, [show, isEdit, activeRecord, propCompany, reset]);

  const handleProjectSelect = () => {
    setValue('project_work', '', { shouldValidate: false });
    const currentTitle = getValues('title');
    if (!currentTitle || currentTitle === autoFilledTitleRef.current) {
      setValue('title', '', { shouldValidate: false });
    }
    autoFilledTitleRef.current = '';
  };

  const handleWorkSelect = (_val, opt) => {
    const rawName = opt?.raw?.project_work_name || '';
    const workName = rawName || (opt?.label ? String(opt.label).replace(/\s*\([^)]*\)\s*$/, '') : '');
    const currentTitle = getValues('title');
    if (!currentTitle || currentTitle === autoFilledTitleRef.current) {
      setValue('title', workName, { shouldValidate: Boolean(workName) });
    }
    autoFilledTitleRef.current = workName;
  };

  const handleFormSubmit = (values) => {
    return onSubmit?.(normalizeBoqPayload(values, isEdit ? 'edit' : 'create'), form);
  };

  const projectDisplay =
    activeRecord?.project?.project_name || activeRecord?.project_name || '—';
  const workDisplay =
    activeRecord?.project_work?.project_work_name || activeRecord?.project_work_name || '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit BOQ Header' : 'Create BOQ Header'}
      icon={isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create BOQ Header'}
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !propCompany && (
          <RHFCompanyField
            name="_company"
            utilsApi={boqApi.getUtils}
            resetFieldsOnChange={['project', 'project_work']}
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
              <Form.Control value={projectDisplay} disabled />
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
              utilsApi={boqApi.getUtils}
              companyId={activeCompany}
              resetFieldsOnChange={['project_work']}
              onValueChange={handleProjectSelect}
            />
          )}
        </Col>

        {/* Project Work */}
        <Col md={6}>
          {isEdit ? (
            <Form.Group>
              <Form.Label>
                Project Work <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={workDisplay} disabled />
              <Form.Text className="text-muted">
                Project work cannot be changed after creation.
              </Form.Text>
            </Form.Group>
          ) : (
            <RHFDropdown
              name="project_work"
              type="erp_boq_project_work"
              label="Project Work"
              required
              utilsApi={boqApi.getUtils}
              companyId={activeCompany}
              dependencies={{ project_code: watchedProject }}
              disabled={!watchedProject}
              disabledPlaceholder="Select project first"
              onValueChange={handleWorkSelect}
            />
          )}
        </Col>

        {/* Title */}
        <Col md={6}>
          <RHFTextInput
            name="title"
            label="Title"
            required
            placeholder="e.g. Phase 1 Civil Works BOQ"
          />
        </Col>

        {/* Status (Edit mode only) */}
        {isEdit && (
          <Col md={6}>
            <RHFDropdown
              name="status"
              type="erp_boq_header_status"
              label="Status"
              required
              utilsApi={boqApi.getUtils}
              isClearable={false}
            />
          </Col>
        )}
      </Row>

      <Alert variant="info" className="mb-0 mt-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
        <small>
          <strong>Note:</strong> BOQ code is auto-generated by the system.
          {isEdit && ' Project and project work cannot be changed after creation.'}
        </small>
      </Alert>
    </CrudModal>
  );
}
