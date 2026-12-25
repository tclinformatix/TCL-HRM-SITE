'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CrudFormModal,
  CrudModal,
  FEATURE_KEYS,
  handleFormError,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  showToast,
  useFeaturePermissions,
  zodResolver,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import { projectApi } from '../utils/projectApi';
import { projectTypeApi } from '../../project-types/utils/projectTypeApi';
import { buildProjectTypeFormConfig } from '../../project-types/config/form.config';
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
  canCreateProjectType: propCanCreateProjectType,
  initialProjectType = '',
  initialProjectTypeName = '',
  disableProjectType = false,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(record?.project_code);
  const { can: projectTypePerm } = useFeaturePermissions(FEATURE_KEYS.PROJECT_TYPES, ['create']);
  const canQuickCreateProjectType =
    propCanCreateProjectType !== undefined
      ? Boolean(propCanCreateProjectType)
      : Boolean(projectTypePerm?.create);

  const [showTypeQuickCreate, setShowTypeQuickCreate] = useState(false);
  const [creatingType, setCreatingType] = useState(false);
  const [createdTypeOption, setCreatedTypeOption] = useState(null);

  // When opened from the list page, list rows omit project_location ID / manager ID;
  // hydrate full detail record before resetting edit values.
  const needsDetailHydration = Boolean(
    show && isEdit && record?.project_code && !record?.project_location?.id
  );
  const { data: fetchedDetail, isFetching: detailLoading } = useQuery({
    queryKey: ['project', 'edit-detail', record?.project_code],
    queryFn: () => projectApi.getById(record.project_code),
    enabled: needsDetailHydration,
    staleTime: 0,
  });

  const effectiveRecord = isEdit ? fetchedDetail || record : null;

  const form = useForm({
    resolver: zodResolver(isEdit ? projectEditSchema : projectCreateSchema),
    defaultValues: getDefaultProjectValues(effectiveRecord, { companyId, initialProjectType }),
  });

  useEffect(() => {
    if (!show) {
      setShowTypeQuickCreate(false);
      setCreatedTypeOption(null);
      return;
    }
    form.reset(getDefaultProjectValues(effectiveRecord, { companyId, initialProjectType }));
  }, [show, effectiveRecord, companyId, initialProjectType, form]);

  const formCompany = useWatch({ control: form.control, name: 'company' });
  const watchedLocation = useWatch({ control: form.control, name: 'project_location' });

  const watchedCompany = String(
    formCompany ||
      effectiveRecord?.project_type?.company?.id ||
      effectiveRecord?.company?.id ||
      companyId ||
      ''
  );

  const quickTypeFormConfig = useMemo(
    () => buildProjectTypeFormConfig({ defaultCompanyId: watchedCompany }),
    [watchedCompany]
  );

  const handleQuickTypeSubmit = useCallback(
    async (payload, typeForm) => {
      setCreatingType(true);
      try {
        const res = await projectTypeApi.create({
          ...payload,
          company: payload.company || watchedCompany,
        });
        const created = res?.data ?? res;
        if (created?.id) {
          setCreatedTypeOption({
            value: String(created.id),
            label: created.type_name || payload.type_name,
          });
          form.setValue('project_type', String(created.id), { shouldValidate: true });
        }
        await queryClient.invalidateQueries({
          predicate: (q) =>
            Array.isArray(q.queryKey) &&
            q.queryKey[0] === 'utils' &&
            q.queryKey[2] === 'erp_pm_project_type',
        });
        setShowTypeQuickCreate(false);
        showToast('Project type created successfully.', 'success');
      } catch (err) {
        handleFormError(err, typeForm, 'Failed to create project type.');
      } finally {
        setCreatingType(false);
      }
    },
    [form, queryClient, watchedCompany]
  );

  const handleValidSubmit = (values) => {
    const payload = normalizeProjectPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const editTypeName =
    effectiveRecord?.project_type?.type_name ||
    effectiveRecord?.project_type_name ||
    initialProjectTypeName ||
    '—';

  const editLocationLabel =
    effectiveRecord?.project_location?.location_name || effectiveRecord?.location_name || '';
  const editManagerLabel = effectiveRecord?.manager?.employee_full_name
    ? `${effectiveRecord.manager.employee_full_name} (${effectiveRecord.manager.employee_id})`
    : effectiveRecord?.manager_name || '';

  return (
    <>
      <CrudModal
        show={show && !showTypeQuickCreate}
        onHide={onHide}
        title={isEdit ? 'Edit Project' : 'Create Project'}
        icon={isEdit ? 'solar:pen-broken' : 'solar:buildings-2-broken'}
        form={form}
        onSubmit={handleValidSubmit}
        submitting={submitting}
        submitDisabled={Boolean(needsDetailHydration && detailLoading && !fetchedDetail)}
        submitLabel={isEdit ? 'Update Project' : 'Create Project'}
        size="lg"
        guideId={guideId}
      >
        <Row className="g-3">
          {!disableProjectType && (
            <RHFCompanyField
              name="company"
              col={12}
              isEdit={isEdit}
              record={effectiveRecord}
              companyName={
                effectiveRecord?.project_type?.company?.company_name ||
                effectiveRecord?.company?.company_name ||
                effectiveRecord?.company_name
              }
              utilsApi={projectApi.getUtils}
              resetFieldsOnChange={['project_type', 'project_location', 'manager', 'customer']}
              required={!isEdit}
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
              <RHFDropdown
                control={form.control}
                name="project_type"
                type="erp_pm_project_type"
                label="Project Type"
                required
                companyId={watchedCompany}
                utilsApi={projectApi.getUtils}
                initialOptions={createdTypeOption ? [createdTypeOption] : undefined}
                quickCreate={
                  canQuickCreateProjectType
                    ? {
                        label: 'New',
                        title: 'Create New Project Type',
                        disabled: !watchedCompany || submitting,
                        onClick: () => setShowTypeQuickCreate(true),
                      }
                    : null
                }
                disabled={submitting || !watchedCompany}
              />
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
              initialOption={
                effectiveRecord?.project_location?.id && editLocationLabel
                  ? { value: String(effectiveRecord.project_location.id), label: editLocationLabel }
                  : undefined
              }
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
              initialOption={
                effectiveRecord?.manager?.employee_id && editManagerLabel
                  ? { value: String(effectiveRecord.manager.employee_id), label: editManagerLabel }
                  : undefined
              }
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

      <CrudFormModal
        show={show && showTypeQuickCreate}
        onHide={() => setShowTypeQuickCreate(false)}
        formConfig={quickTypeFormConfig}
        title="Create Project Type"
        submitLabel="Create Project Type"
        onSubmit={handleQuickTypeSubmit}
        submitting={creatingType}
      />
    </>
  );
}