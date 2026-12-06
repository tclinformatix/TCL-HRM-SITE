'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFCompanyField, RHFDropdown, RHFTextInput } from '@/core';
import { workBreakdownApi } from '../utils/workBreakdownApi';
import {
  workBreakdownCreateSchema,
  workBreakdownEditSchema,
  getDefaultWorkBreakdownValues,
  normalizeWorkBreakdownPayload,
} from '../config/form.config';

export default function WorkBreakdownModal({
  show,
  onHide,
  record = null,
  companyId = '',
  preselectedProject = '',
  preselectedProjectLabel = '',
  preselectedWorkType = '',
  preselectedWorkTypeLabel = '',
  preselectedParent = '',
  preselectedParentLabel = '',
  disableWorkType = false,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const isChildCreate = Boolean(!isEdit && preselectedParent);
  const isContextLocked = isChildCreate || disableWorkType;

  const form = useForm({
    resolver: zodResolver(isEdit ? workBreakdownEditSchema : workBreakdownCreateSchema),
    defaultValues: getDefaultWorkBreakdownValues(record, {
      companyId,
      projectCode: preselectedProject,
      workTypeId: preselectedWorkType,
      parentId: preselectedParent,
    }),
  });

  useEffect(() => {
    if (show) {
      form.reset(
        getDefaultWorkBreakdownValues(record, {
          companyId,
          projectCode: preselectedProject,
          workTypeId: preselectedWorkType,
          parentId: preselectedParent,
        })
      );
    }
  }, [show, record, companyId, preselectedProject, preselectedWorkType, preselectedParent, form]);

  const watchedCompany = form.watch('company') || companyId;
  const watchedProject = form.watch('project') || preselectedProject;

  const handleValidSubmit = (values) => {
    const payload = normalizeWorkBreakdownPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const editProjectLabel = record?.project?.project_name
    ? `${record.project.project_name}${record.project.project_code ? ` (${record.project.project_code})` : ''}`
    : record?.project_name || '—';

  const editParentLabel = record?.parent?.name
    ? `${record.parent.name}${record.parent.code ? ` (${record.parent.code})` : ''}`
    : 'Root Level';

  const title = isEdit
    ? 'Edit Work Breakdown'
    : isChildCreate
      ? 'Create Child Work Breakdown'
      : 'Create Work Breakdown';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={title}
      icon={isEdit ? 'solar:pen-broken' : 'solar:folder-open-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Work Breakdown'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              isEdit={true}
              record={record}
              companyName={record?.work_type?.company?.company_name}
              utilsApi={workBreakdownApi.getUtils}
            />
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Project</Form.Label>
                <Form.Control value={editProjectLabel} disabled />
              </Form.Group>
            </Col>
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Work Type</Form.Label>
                <Form.Control value={record?.work_type?.work_type || '—'} disabled />
              </Form.Group>
            </Col>
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Parent Work Breakdown</Form.Label>
                <Form.Control value={editParentLabel} disabled />
              </Form.Group>
            </Col>
          </>
        ) : isContextLocked ? (
          <>
            {preselectedProjectLabel && (
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Project</Form.Label>
                  <Form.Control value={preselectedProjectLabel} disabled />
                </Form.Group>
              </Col>
            )}
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Work Type</Form.Label>
                <Form.Control
                  value={preselectedWorkTypeLabel || `Work Type #${preselectedWorkType}`}
                  disabled
                />
              </Form.Group>
            </Col>
            {isChildCreate && (
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Parent Work Breakdown</Form.Label>
                  <Form.Control
                    value={preselectedParentLabel || `Breakdown #${preselectedParent}`}
                    disabled
                  />
                </Form.Group>
              </Col>
            )}
          </>
        ) : (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              utilsApi={workBreakdownApi.getUtils}
              resetFieldsOnChange={['project', 'work_type', 'parent']}
              disabled={submitting}
            />

            <Col md={12}>
              <RHFDropdown
                control={form.control}
                name="project"
                type="erp_pm_project"
                label="Project"
                required
                companyId={watchedCompany}
                utilsApi={workBreakdownApi.getUtils}
                onValueChange={() => form.setValue('work_type', '')}
                disabled={submitting}
              />
            </Col>

            <Col md={12}>
              <RHFDropdown
                control={form.control}
                name="work_type"
                type="erp_pm_work_type"
                label="Work Type"
                required
                companyId={watchedCompany}
                utilsApi={workBreakdownApi.getUtils}
                dependencies={{ project_code: watchedProject }}
                disabled={submitting || !watchedProject}
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Work Breakdown Name"
            required
            placeholder="e.g. Architectural Plans, Foundation Excavation"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
