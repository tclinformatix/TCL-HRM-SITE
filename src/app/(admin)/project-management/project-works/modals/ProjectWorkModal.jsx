'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
} from '@/core';
import { projectWorkApi } from '../utils/projectWorkApi';
import {
  projectWorkCreateSchema,
  projectWorkEditSchema,
  getDefaultProjectWorkValues,
  getTodayDhaka,
  normalizeProjectWorkPayload,
} from '../config/form.config';

export default function ProjectWorkModal({
  show,
  onHide,
  record = null,
  companyId = '',
  preselectedProject = '',
  preselectedProjectName = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.project_work_id);
  const isProjectFixed = Boolean(preselectedProject);

  const form = useForm({
    resolver: zodResolver(isEdit ? projectWorkEditSchema : projectWorkCreateSchema),
    defaultValues: getDefaultProjectWorkValues(record, {
      companyId,
      projectCode: preselectedProject,
    }),
  });

  useEffect(() => {
    if (show) {
      form.reset(
        getDefaultProjectWorkValues(record, {
          companyId,
          projectCode: preselectedProject,
        })
      );
    }
  }, [show, record, companyId, preselectedProject, form]);

  const watchedCompany = form.watch('company') || companyId;
  const watchedProject = isProjectFixed
    ? preselectedProject
    : form.watch('project') || record?.project_code || '';

  const handleValidSubmit = (values) => {
    const payload = normalizeProjectWorkPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const lockedCode = isEdit ? record?.project_code : preselectedProject;
  const lockedName = isEdit ? record?.project_name : preselectedProjectName;
  const isCompletedOrClosed = ['completed', 'closed'].includes(
    String(record?.project_work_status || '').toLowerCase()
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Work' : 'Add Work'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:clipboard-list-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Add Work'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !isProjectFixed && (
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={projectWorkApi.getUtils}
            resetFieldsOnChange={['project', 'parent_work']}
            disabled={submitting}
          />
        )}

        <Col md={12}>
          {isEdit || isProjectFixed ? (
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Project</Form.Label>
              <Form.Control
                value={
                  lockedCode && lockedName
                    ? `${lockedCode} — ${lockedName}`
                    : lockedName || lockedCode || '—'
                }
                disabled
              />
            </Form.Group>
          ) : (
            <RHFDropdown
              control={form.control}
              name="project"
              type="erp_pm_project"
              label="Project"
              required
              companyId={watchedCompany}
              utilsApi={projectWorkApi.getUtils}
              onValueChange={() => form.setValue('parent_work', '')}
              disabled={submitting}
            />
          )}
        </Col>

        <Col md={isEdit ? 4 : 6}>
          <RHFTextInput
            control={form.control}
            name="project_work_name"
            label="Work Name"
            required
            placeholder="e.g. Foundation Work Phase 1"
            disabled={submitting}
          />
        </Col>

        <Col md={isEdit ? 4 : 6}>
          <RHFDatePicker
            control={form.control}
            name="expected_delivery_date"
            label="Expected Delivery Date"
            min={isEdit && isCompletedOrClosed ? undefined : getTodayDhaka()}
            disabled={submitting}
          />
        </Col>

        {isEdit && (
          <Col md={4}>
            <RHFDropdown
              control={form.control}
              name="project_work_status"
              type="erp_pm_project_work_status"
              label="Status"
              required
              companyId={watchedCompany}
              utilsApi={projectWorkApi.getUtils}
              disabled={submitting}
            />
          </Col>
        )}

        <Col md={12}>
          <RHFDropdown
            control={form.control}
            name="parent_work"
            type="erp_pm_project_work"
            label="Parent Work"
            placeholder="None (optional)"
            companyId={watchedCompany}
            utilsApi={projectWorkApi.getUtils}
            dependencies={{ project_code: watchedProject }}
            disabled={submitting || !watchedProject}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
