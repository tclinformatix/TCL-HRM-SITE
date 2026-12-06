'use client';

import { useEffect, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  showToast,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import { projectApi } from '../utils/projectApi';
import { projectTypeApi } from '../../project-types/utils/projectTypeApi';
import {
  projectCreateSchema,
  projectEditSchema,
  getDefaultProjectValues,
  normalizeProjectPayload,
} from '../config/form.config';

export default function ProjectModal({
  show,
  onHide,
  record = null,
  companyId = '',
  canCreateProjectType = false,
  initialProjectType = '',
  initialProjectTypeName = '',
  disableProjectType = false,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.project_code);

  // Inline quick-create project type state
  const [showTypeCreate, setShowTypeCreate] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [creatingType, setCreatingType] = useState(false);
  const [createdTypeOption, setCreatedTypeOption] = useState(null);

  const form = useForm({
    resolver: zodResolver(isEdit ? projectEditSchema : projectCreateSchema),
    defaultValues: getDefaultProjectValues(record, { companyId, initialProjectType }),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultProjectValues(record, { companyId, initialProjectType }));
      setShowTypeCreate(false);
      setNewTypeName('');
      setCreatedTypeOption(null);
    }
  }, [show, record, companyId, initialProjectType, form]);

  const watchedCompany =
    form.watch('company') ||
    record?.project_type?.company?.id ||
    record?.company?.id ||
    companyId ||
    '';
  const watchedLocation = form.watch('project_location');

  const handleQuickCreateType = async () => {
    const trimmed = newTypeName.trim();
    if (!watchedCompany || trimmed.length < 2) return;
    setCreatingType(true);
    try {
      const res = await projectTypeApi.create({
        company: watchedCompany,
        type_name: trimmed,
      });
      const created = res?.data ?? res;
      if (created?.id) {
        setCreatedTypeOption({
          value: String(created.id),
          label: created.type_name || trimmed,
        });
        form.setValue('project_type', String(created.id), { shouldValidate: true });
      }
      setShowTypeCreate(false);
      setNewTypeName('');
      showToast('Project type created successfully.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to create project type.', 'danger');
    } finally {
      setCreatingType(false);
    }
  };

  const handleValidSubmit = (values) => {
    const payload = normalizeProjectPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const editTypeName =
    record?.project_type?.type_name || record?.project_type_name || initialProjectTypeName || '—';

  const editLocationLabel = record?.project_location?.location_name || record?.location_name || '';
  const editManagerLabel = record?.manager?.employee_full_name
    ? `${record.manager.employee_full_name} (${record.manager.employee_id})`
    : record?.manager_name || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Project' : 'Create Project'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:buildings-2-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Update Project' : 'Create Project'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !disableProjectType && (
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={projectApi.getUtils}
            resetFieldsOnChange={['project_type', 'project_location', 'manager', 'customer']}
            disabled={submitting}
          />
        )}

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="project_name"
            label="Project Name"
            required
            placeholder="e.g. Dhaka Ring Road Phase 2"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            control={form.control}
            name="short_name"
            label="Short Name"
            placeholder="e.g. DRR-P2"
            maxLength={50}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          {isEdit || disableProjectType ? (
            <Form.Group>
              <Form.Label className="fw-semibold fs-13">Project Type</Form.Label>
              <Form.Control value={editTypeName} disabled />
            </Form.Group>
          ) : (
            <div>
              <RHFDropdown
                control={form.control}
                name="project_type"
                type="erp_pm_project_type"
                label="Project Type"
                required
                companyId={watchedCompany}
                utilsApi={projectApi.getUtils}
                initialOptions={createdTypeOption ? [createdTypeOption] : undefined}
                disabled={submitting || !watchedCompany}
              />

              {canCreateProjectType && watchedCompany && !showTypeCreate && (
                <AppButton
                  variant="link"
                  size="sm"
                  type="button"
                  className="p-0 mt-1 text-decoration-none"
                  onClick={() => setShowTypeCreate(true)}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                  Add new project type
                </AppButton>
              )}

              {canCreateProjectType && showTypeCreate && (
                <div className="d-flex align-items-start gap-2 mt-2">
                  <Form.Control
                    size="sm"
                    autoFocus
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickCreateType();
                      }
                    }}
                    placeholder="New type name (e.g. Residential)"
                    disabled={creatingType}
                  />
                  <AppButton
                    variant="primary"
                    size="sm"
                    type="button"
                    className="flex-shrink-0"
                    onClick={handleQuickCreateType}
                    disabled={creatingType || newTypeName.trim().length < 2}
                  >
                    {creatingType ? 'Saving…' : 'Create'}
                  </AppButton>
                  <AppButton
                    variant="secondary"
                    size="sm"
                    type="button"
                    className="flex-shrink-0"
                    onClick={() => {
                      setShowTypeCreate(false);
                      setNewTypeName('');
                    }}
                    disabled={creatingType}
                  >
                    Cancel
                  </AppButton>
                </div>
              )}
            </div>
          )}
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="project_value"
            label="Project Value"
            min={0.01}
            step="0.01"
            placeholder="e.g. 5000000.00"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <Controller
            control={form.control}
            name="customer"
            render={({ field }) => (
              <CustomerPicker
                companyId={watchedCompany}
                value={field.value}
                label="Client (Customer)"
                placeholder="Internal project — no client"
                onChange={(id) => field.onChange(id || '')}
                disabled={submitting || !watchedCompany}
              />
            )}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="project_location"
            type="erp_pm_location"
            label="Location"
            required
            companyId={watchedCompany}
            utilsApi={projectApi.getUtils}
            initialLabel={editLocationLabel || undefined}
            onValueChange={() => form.setValue('manager', '')}
            disabled={submitting || !watchedCompany}
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            control={form.control}
            name="manager"
            type="erp_pm_manager"
            label="Manager"
            companyId={watchedCompany}
            utilsApi={projectApi.getUtils}
            dependencies={{ location_id: watchedLocation }}
            initialLabel={editManagerLabel || undefined}
            placeholder={
              !watchedCompany
                ? 'Select company first'
                : !watchedLocation
                  ? 'Select location first'
                  : 'Search manager…'
            }
            disabled={submitting || !watchedCompany || !watchedLocation}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
