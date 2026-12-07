'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFTextarea,
  AppButton,
  IconifyIcon,
  useDropdownSource,
  useFeaturePermissions,
  FEATURE_KEYS,
  zodResolver,
} from '@/core';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter';
import { workTypeApi } from '@/app/(admin)/project-management/work-type/utils/workTypeApi';
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi';
import { boqLineItemApi } from '../utils/boqItemApi';
import {
  boqItemSchema,
  BOQ_ITEM_DEFAULT_VALUES,
  normalizeBoqItemPayload,
} from '../config/form.config';
import SelectWorkBreakdownModal from './SelectWorkBreakdownModal';

const UOM_CREATE_FIELDS = [
  { name: 'name', label: 'Unit Name', placeholder: 'e.g. Kilogram', required: true },
  { name: 'symbol', label: 'Symbol', placeholder: 'e.g. kg', required: true },
];

export default function BoqItemModal({
  show,
  mode = 'create',
  record = null,
  item = null,
  company = '',
  companyId = '',
  preselectedProjectCode = '',
  preselectedBoqHeaderPk = '',
  selectedWorkBreakdown = null,
  canCreateWorkType: propCanCreateWorkType,
  canCreateUnit: propCanCreateUnit,
  canCreateWorkBreakdown: propCanCreateWorkBreakdown,
  onHide,
  onSubmit,
  submitting = false,
  showSaveAndNew = false,
  resetToken = 0,
  submittingAction = null,
  guideId,
}) {
  const activeRecord = record || item;
  const isEdit = mode === 'edit' || Boolean(activeRecord);
  const propCompany = company || companyId || '';
  const queryClient = useQueryClient();

  const { can: workTypePerm } = useFeaturePermissions(FEATURE_KEYS.WORK_TYPE, ['create']);
  const { can: workBreakdownPerm } = useFeaturePermissions(FEATURE_KEYS.WORK_BREAKDOWN, ['create']);
  const { can: uomPerm } = useFeaturePermissions(
    { featureName: 'unit-of-measurement', isHrm: false },
    ['create']
  );

  const canCreateWorkType =
    propCanCreateWorkType !== undefined ? propCanCreateWorkType : Boolean(workTypePerm?.create);
  const canCreateWorkBreakdown =
    propCanCreateWorkBreakdown !== undefined
      ? propCanCreateWorkBreakdown
      : Boolean(workBreakdownPerm?.create);
  const canCreateUnit =
    propCanCreateUnit !== undefined ? propCanCreateUnit : Boolean(uomPerm?.create);

  const form = useForm({
    resolver: zodResolver(boqItemSchema),
    defaultValues: { ...BOQ_ITEM_DEFAULT_VALUES, _company: propCompany },
  });

  const { reset, watch, setValue, control, formState: { errors } } = form;

  const watchedCompany = watch('_company');
  const activeCompany = propCompany || watchedCompany || '';
  const watchedProject = watch('project_code');
  const watchedWorkType = watch('work_type');
  const watchedQuantity = watch('quantity');
  const watchedRate = watch('rate');

  const [pendingAddNew, setPendingAddNew] = useState(false);
  const [wbSelectionModalOpen, setWbSelectionModalOpen] = useState(false);
  const [selectedWb, setSelectedWb] = useState(null);

  const [showWtCreate, setShowWtCreate] = useState(false);
  const [wtCreateName, setWtCreateName] = useState('');
  const [wtCreateError, setWtCreateError] = useState('');
  const [wtCreating, setWtCreating] = useState(false);

  const resolvedPreselectedProject = useMemo(() => {
    if (selectedWorkBreakdown) {
      if (typeof selectedWorkBreakdown.project === 'object' && selectedWorkBreakdown.project) {
        return selectedWorkBreakdown.project.project_code || '';
      }
      return selectedWorkBreakdown.project_code || '';
    }
    return preselectedProjectCode || '';
  }, [selectedWorkBreakdown, preselectedProjectCode]);

  const resolvedPreselectedWorkType = useMemo(() => {
    if (selectedWorkBreakdown) {
      if (typeof selectedWorkBreakdown.work_type === 'object' && selectedWorkBreakdown.work_type) {
        return String(selectedWorkBreakdown.work_type.id || '');
      }
      return String(selectedWorkBreakdown.work_type_id || selectedWorkBreakdown.work_type || '');
    }
    return '';
  }, [selectedWorkBreakdown]);

  // Used to match edit-mode work_type name -> id once options load
  const { options: workTypeOptions } = useDropdownSource('erp_pm_work_type', {
    utilsApi: boqLineItemApi.getUtils,
    companyId: activeCompany,
    dependencies: { project_code: watchedProject },
    enabled: Boolean(show && isEdit && activeCompany && watchedProject),
  });

  const uomSource = useDropdownSource('erp_boq_uom', {
    utilsApi: boqLineItemApi.getUtils,
    companyId: activeCompany,
    enabled: Boolean(show && activeCompany && canCreateUnit),
  });

  const prevShowRef = useRef(false);

  useEffect(() => {
    if (!show) {
      prevShowRef.current = false;
      setShowWtCreate(false);
      setWtCreateName('');
      setWtCreateError('');
      setWtCreating(false);
      setSelectedWb(null);
      setWbSelectionModalOpen(false);
      setPendingAddNew(false);
      return;
    }

    if (!prevShowRef.current) {
      prevShowRef.current = true;
      if (isEdit && activeRecord) {
        // Detail serializer nests work_breakdown as { pk, work_type, name, code }.
        // Read pk first so saving never sends NaN -> null.
        const wbId =
          activeRecord.work_breakdown?.pk ??
          activeRecord.work_breakdown?.id ??
          (typeof activeRecord.work_breakdown === 'object' ? '' : activeRecord.work_breakdown ?? '');
        const wtId =
          activeRecord.work_type?.id ??
          activeRecord.work_type_id ??
          (typeof activeRecord.work_type === 'number' ? activeRecord.work_type : '');

        reset({
          project_code: activeRecord.project_code || '',
          boq_header: String(activeRecord.boq_header_pk ?? activeRecord.boq_header ?? ''),
          work_type: wtId ? String(wtId) : '',
          work_breakdown: wbId ? String(wbId) : '',
          item_name: activeRecord.item_name ?? '',
          description: activeRecord.description ?? '',
          unit: activeRecord.unit ? String(activeRecord.unit) : '',
          quantity: activeRecord.quantity ?? '',
          rate: activeRecord.rate ?? '',
          reference_to_client_BOQ: activeRecord.reference_to_client_BOQ ?? '',
        });

        if (activeRecord.work_breakdown && typeof activeRecord.work_breakdown === 'object') {
          setSelectedWb(activeRecord.work_breakdown);
        } else if (activeRecord.work_breakdown_name) {
          setSelectedWb({
            id: wbId,
            name: activeRecord.work_breakdown_name,
            code: activeRecord.work_breakdown_code || '',
          });
        }
      } else {
        reset({
          ...BOQ_ITEM_DEFAULT_VALUES,
          _company: propCompany,
          project_code: resolvedPreselectedProject,
          boq_header: preselectedBoqHeaderPk ? String(preselectedBoqHeaderPk) : '',
          work_type: resolvedPreselectedWorkType,
          work_breakdown: selectedWorkBreakdown?.id ? String(selectedWorkBreakdown.id) : '',
        });
        if (selectedWorkBreakdown) {
          setSelectedWb(selectedWorkBreakdown);
        }
      }
    }
  }, [
    show,
    isEdit,
    activeRecord,
    propCompany,
    resolvedPreselectedProject,
    preselectedBoqHeaderPk,
    resolvedPreselectedWorkType,
    selectedWorkBreakdown,
    reset,
  ]);

  // Resolve edit-mode work_type ID from work_breakdown.work_type name once options load
  useEffect(() => {
    if (!show || !isEdit || !activeRecord || watchedWorkType) return;
    const wtName = activeRecord.work_breakdown?.work_type || activeRecord.work_type;
    if (!wtName || typeof wtName !== 'string') return;
    const matched = workTypeOptions.find(
      (opt) => opt.label === wtName || opt.raw?.work_type === wtName
    );
    if (matched) {
      setValue('work_type', String(matched.value), { shouldValidate: false });
    }
  }, [show, isEdit, activeRecord, watchedWorkType, workTypeOptions, setValue]);

  // Reset fields after "Save and Add Another"
  useEffect(() => {
    if (!show || !resetToken || isEdit) return;
    reset({
      _company: watchedCompany || propCompany,
      project_code: watchedProject || resolvedPreselectedProject,
      boq_header: form.getValues('boq_header') || (preselectedBoqHeaderPk ? String(preselectedBoqHeaderPk) : ''),
      work_type: resolvedPreselectedWorkType,
      work_breakdown: selectedWorkBreakdown?.id ? String(selectedWorkBreakdown.id) : '',
      item_name: '',
      description: '',
      unit: '',
      quantity: '',
      rate: '',
      reference_to_client_BOQ: '',
    });
    if (!selectedWorkBreakdown) {
      setSelectedWb(null);
    }
    setShowWtCreate(false);
    setWtCreateName('');
    setWtCreateError('');
    setPendingAddNew(false);
  }, [resetToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const estimatedCost = ceilTo3Decimals(
    (Number(watchedQuantity) || 0) * (Number(watchedRate) || 0)
  );
  const estimatedCostText = formatCeil3Decimals(estimatedCost);
  const mainFormDisabled = showWtCreate || submitting;

  const handleWtCreate = async () => {
    setWtCreating(true);
    setWtCreateError('');
    try {
      const created = await workTypeApi.create({
        company: activeCompany,
        project: watchedProject,
        work_type: wtCreateName.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
      const rec = created?.data ?? created;
      const newId = String(rec?.pk ?? rec?.id ?? rec?.work_type_id ?? rec?.work_type?.id ?? '');
      if (newId) {
        setValue('work_type', newId, { shouldValidate: true });
        setValue('work_breakdown', '', { shouldValidate: false });
        setSelectedWb(null);
      }
      setShowWtCreate(false);
      setWtCreateName('');
    } catch (err) {
      setWtCreateError(err?.message || 'Failed to create work type.');
    } finally {
      setWtCreating(false);
    }
  };

  const handleUnitCreate = async ({ name, symbol }) => {
    const created = await uomApi.create({ company: activeCompany, name, symbol });
    await queryClient.invalidateQueries({ queryKey: ['dropdown'] });
    const rec = created?.data ?? created;
    const newId = String(rec?.pk ?? rec?.id ?? '');
    if (newId) {
      setValue('unit', newId, { shouldValidate: true });
    }
    return newId;
  };

  const handleFormSubmit = (values) => {
    const payload = normalizeBoqItemPayload(values);
    if (showSaveAndNew && !isEdit) {
      return onSubmit?.(payload, { addNew: pendingAddNew, form });
    }
    return onSubmit?.(payload, form);
  };

  const useCustomFooter = Boolean(showSaveAndNew && !isEdit);

  return (
    <>
      <CrudModal
        show={show && !wbSelectionModalOpen}
        onHide={onHide}
        title={isEdit ? 'Edit BOQ Item' : 'Add BOQ Item'}
        icon={isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken'}
        size="lg"
        form={form}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        submitLabel={isEdit ? 'Save Changes' : 'Add Item'}
        submitDisabled={showWtCreate}
        showSubmit={!useCustomFooter}
        guideId={guideId}
        extraRight={
          useCustomFooter ? (
            <>
              <AppButton
                variant="primary"
                type="submit"
                onClick={() => setPendingAddNew(false)}
                disabled={submitting || showWtCreate}
                loading={submitting && submittingAction === 'save'}
                icon="solar:diskette-broken"
              >
                Add Item
              </AppButton>
              <AppButton
                variant="outline-primary"
                type="submit"
                onClick={() => setPendingAddNew(true)}
                disabled={submitting || showWtCreate}
                loading={submitting && submittingAction === 'saveAndNew'}
                icon="solar:diskette-broken"
              >
                Save and Add Another
              </AppButton>
            </>
          ) : undefined
        }
      >
        <Row className="g-3">
          {!isEdit && !propCompany && (
            <RHFCompanyField
              name="_company"
              utilsApi={boqLineItemApi.getUtils}
              resetFieldsOnChange={['project_code', 'boq_header', 'work_type', 'work_breakdown']}
              required
            />
          )}
          {/* Project */}
          <Col md={6}>
            <RHFDropdown
              name="project_code"
              type="erp_pm_project"
              label="Project"
              required
              utilsApi={boqLineItemApi.getUtils}
              companyId={activeCompany}
              disabled={
                Boolean(selectedWorkBreakdown) ||
                Boolean(preselectedProjectCode) ||
                mainFormDisabled
              }
              resetFieldsOnChange={['boq_header', 'work_type', 'work_breakdown']}
              onValueChange={() => setSelectedWb(null)}
            />
          </Col>

          {/* BOQ Header */}
          <Col md={6}>
            <RHFDropdown
              name="boq_header"
              type="erp_boq_item_header_pk"
              label="BOQ Header"
              required
              utilsApi={boqLineItemApi.getUtils}
              companyId={activeCompany}
              dependencies={{ project_code: watchedProject }}
              disabled={
                !watchedProject || Boolean(preselectedBoqHeaderPk) || mainFormDisabled
              }
              disabledPlaceholder="Select project first"
            />
          </Col>

          {/* Item Name */}
          <Col md={12}>
            <RHFTextInput
              name="item_name"
              label="Item Name"
              required
              placeholder="e.g. Excavation or Concrete works..."
              disabled={mainFormDisabled}
            />
          </Col>

          {/* Work Type + inline quick-create */}
          <Col lg={6} md={12}>
            <Form.Group>
              <Form.Label>
                Work Type <span className="text-danger">*</span>
              </Form.Label>
              <div className="d-flex gap-2 align-items-start">
                <div className="flex-grow-1">
                  <RHFDropdown
                    name="work_type"
                    type="erp_pm_work_type"
                    showLabel={false}
                    required
                    utilsApi={boqLineItemApi.getUtils}
                    companyId={activeCompany}
                    dependencies={{ project_code: watchedProject }}
                    disabled={
                      !watchedProject || Boolean(selectedWorkBreakdown) || mainFormDisabled
                    }
                    disabledPlaceholder="Select project first"
                    resetFieldsOnChange={['work_breakdown']}
                    onValueChange={() => setSelectedWb(null)}
                  />
                </div>
                {canCreateWorkType && !showWtCreate && !selectedWorkBreakdown && (
                  <AppButton
                    variant="outline-primary"
                    size="sm"
                    style={{ marginTop: '2px' }}
                    onClick={() => {
                      setShowWtCreate(true);
                      setWtCreateError('');
                    }}
                    disabled={submitting || !watchedProject}
                    title="Create new work type"
                    type="button"
                  >
                    <IconifyIcon icon="solar:add-circle-broken" />
                  </AppButton>
                )}
              </div>

              {showWtCreate && (
                <div className="border rounded p-3 mt-2 bg-light">
                  <div className="fw-semibold small mb-2 text-primary">
                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                    New Work Type
                  </div>
                  {wtCreateError && (
                    <Alert variant="danger" className="mb-2 py-2 small">
                      <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                      {wtCreateError}
                    </Alert>
                  )}
                  <Form.Group className="mb-2">
                    <Form.Label className="small mb-1">
                      Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      value={wtCreateName}
                      onChange={(e) => setWtCreateName(e.target.value)}
                      placeholder="Work type name..."
                      disabled={wtCreating}
                    />
                  </Form.Group>
                  <div className="d-flex gap-2 justify-content-end">
                    <AppButton
                      variant="secondary"
                      size="sm"
                      type="button"
                      disabled={wtCreating}
                      onClick={() => {
                        setShowWtCreate(false);
                        setWtCreateName('');
                        setWtCreateError('');
                      }}
                    >
                      Cancel
                    </AppButton>
                    <AppButton
                      variant="primary"
                      size="sm"
                      type="button"
                      disabled={wtCreating || !wtCreateName.trim()}
                      onClick={handleWtCreate}
                    >
                      {wtCreating ? 'Saving...' : 'Save'}
                    </AppButton>
                  </div>
                </div>
              )}
            </Form.Group>
          </Col>

          {/* Work Breakdown Tree Picker */}
          <Col lg={6} md={12}>
            <Form.Group>
              <Form.Label>
                Work Breakdown <span className="text-danger">*</span>
              </Form.Label>
              <div
                className="position-relative"
                style={{
                  cursor:
                    !watchedProject || !watchedWorkType || mainFormDisabled
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                <Form.Control
                  type="text"
                  readOnly
                  value={
                    selectedWb
                      ? selectedWb.code
                        ? `${selectedWb.name} (${selectedWb.code})`
                        : selectedWb.name || ''
                      : ''
                  }
                  placeholder={
                    !watchedProject
                      ? 'Select Project first'
                      : !watchedWorkType
                        ? 'Select Work Type first'
                        : 'Select Work Breakdown...'
                  }
                  onClick={() => {
                    if (watchedProject && watchedWorkType && !mainFormDisabled) {
                      setWbSelectionModalOpen(true);
                    }
                  }}
                  isInvalid={Boolean(errors.work_breakdown)}
                  disabled={mainFormDisabled}
                  style={{
                    paddingRight: selectedWb ? '55px' : '35px',
                    cursor:
                      !watchedProject || !watchedWorkType || mainFormDisabled
                        ? 'not-allowed'
                        : 'pointer',
                  }}
                />
                <div
                  className="position-absolute end-0 top-50 translate-middle-y d-flex align-items-center gap-1 me-2"
                  style={{ pointerEvents: 'none' }}
                >
                  <IconifyIcon icon="solar:alt-arrow-down-broken" className="text-muted fs-16" />
                </div>

                {selectedWb && !mainFormDisabled && !selectedWorkBreakdown && (
                  <button
                    type="button"
                    className="btn btn-link p-0 position-absolute end-0 top-50 translate-middle-y d-flex align-items-center justify-content-center me-4"
                    style={{ width: '24px', height: '24px', zIndex: 4 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setValue('work_breakdown', '', { shouldValidate: true });
                      setSelectedWb(null);
                    }}
                  >
                    <IconifyIcon
                      icon="solar:close-circle-bold-duotone"
                      className="text-danger fs-18"
                    />
                  </button>
                )}
              </div>
              {errors.work_breakdown?.message && (
                <div className="text-danger small mt-1">{errors.work_breakdown.message}</div>
              )}
            </Form.Group>
          </Col>

          {/* Unit */}
          <Col lg={3} md={6}>
            {canCreateUnit ? (
              <Controller
                name="unit"
                control={control}
                render={({ field, fieldState: { error } }) => (
                  <Form.Group>
                    <CreatableSearchSelect
                      label="Unit"
                      required
                      options={uomSource.options}
                      fetchOptions={uomSource.fetchOptions}
                      hasMore={uomSource.hasMore}
                      nextUrl={uomSource.nextUrl}
                      loading={uomSource.isLoading}
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e?.target ? e.target.value : e)}
                      placeholder="Select Unit"
                      disabled={mainFormDisabled}
                      canCreate={canCreateUnit}
                      fields={UOM_CREATE_FIELDS}
                      onCreate={handleUnitCreate}
                      createTitle="New Unit of Measure"
                      addButtonTitle="Create new unit"
                      entityLabel="unit"
                    />
                    {error?.message && (
                      <div className="text-danger small mt-1">{error.message}</div>
                    )}
                  </Form.Group>
                )}
              />
            ) : (
              <RHFDropdown
                name="unit"
                type="erp_boq_uom"
                label="Unit"
                required
                utilsApi={boqLineItemApi.getUtils}
                companyId={activeCompany}
                disabled={mainFormDisabled}
              />
            )}
          </Col>

          {/* Quantity */}
          <Col lg={3} md={6}>
            <RHFNumberInput
              name="quantity"
              label="Quantity"
              required
              min={0}
              step="any"
              placeholder="0.000"
              disabled={mainFormDisabled}
            />
          </Col>

          {/* Rate */}
          <Col lg={3} md={6}>
            <RHFNumberInput
              name="rate"
              label="Rate"
              required
              min={0}
              step="any"
              placeholder="0.000"
              disabled={mainFormDisabled}
            />
          </Col>

          {/* Estimated Cost (Live Read-only) */}
          <Col lg={3} md={6}>
            <Form.Group>
              <Form.Label>Estimated Cost</Form.Label>
              <Form.Control type="text" value={estimatedCostText} readOnly className="bg-light" />
            </Form.Group>
          </Col>

          {/* Description */}
          <Col md={12}>
            <RHFTextarea
              name="description"
              label="Description"
              required
              rows={2}
              placeholder="Item description..."
              disabled={mainFormDisabled}
            />
          </Col>

          {/* Reference to Client BOQ */}
          <Col md={12}>
            <RHFTextInput
              name="reference_to_client_BOQ"
              label="Reference to Client BOQ"
              placeholder="Optional reference code or clause..."
              disabled={mainFormDisabled}
            />
          </Col>
        </Row>
      </CrudModal>

      <SelectWorkBreakdownModal
        show={wbSelectionModalOpen}
        onHide={() => setWbSelectionModalOpen(false)}
        companyId={activeCompany}
        preselectedProjectCode={watchedProject}
        preselectedWorkTypeId={watchedWorkType}
        canCreateWorkBreakdown={canCreateWorkBreakdown}
        onSelect={(node) => {
          const nodeId = node?.id ?? node?.pk;
          setSelectedWb(node);
          setValue('work_breakdown', nodeId ? String(nodeId) : '', { shouldValidate: true });
          setWbSelectionModalOpen(false);
        }}
      />
    </>
  );
}
