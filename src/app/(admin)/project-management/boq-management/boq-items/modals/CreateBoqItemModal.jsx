'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

import { boqLineItemApi } from '../utils/boqItemApi';
import { workTypeApi } from '@/app/(admin)/project-management/work-type/utils/workTypeApi';
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi';
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter';
import SelectWorkBreakdownModal from './SelectWorkBreakdownModal';

const CreateBoqItemModal = ({
    show,
    onHide,
    onSubmit,
    companyId = '',
    preselectedProjectCode = '',
    preselectedBoqHeaderPk = '',
    canCreateWorkType = false,
    canCreateUnit = false,
    submitting = false,
    onRefreshUtils,
    selectedWorkBreakdown = null,
    showSaveAndNew = false,
    resetToken = 0,
    submittingAction = null,
}) => {
    const EMPTY = {
        project_code: '',
        boq_header: '',
        work_type: '',
        work_breakdown: '',
        item_name: '',
        description: '',
        unit: '',
        quantity: '',
        rate: '',
        reference_to_client_BOQ: '',
    };

    const [formData, setFormData] = useState(EMPTY);
    const [pendingAddNew, setPendingAddNew] = useState(false);

    // ── Inline WT create state ─────────────────────────────────────────────────
    const [showWtCreate, setShowWtCreate] = useState(false);
    const [wtCreateName, setWtCreateName] = useState('');
    const [wtCreateError, setWtCreateError] = useState('');
    const [wtCreating, setWtCreating] = useState(false);

    // ── Inline WB create state ─────────────────────────────────────────────────
    const [validationErrors, setValidationErrors] = useState({});

    const [wbSelectionModalOpen, setWbSelectionModalOpen] = useState(false);
    const [selectedWb, setSelectedWb] = useState(null);

    const resolvedProjectCode = useMemo(() => {
        if (selectedWorkBreakdown) {
            if (typeof selectedWorkBreakdown.project === 'object' && selectedWorkBreakdown.project !== null) {
                return selectedWorkBreakdown.project.project_code || '';
            }
            return selectedWorkBreakdown.project_code || '';
        }
        return '';
    }, [selectedWorkBreakdown]);

    const resolvedWorkTypeId = useMemo(() => {
        if (selectedWorkBreakdown) {
            if (typeof selectedWorkBreakdown.work_type === 'object' && selectedWorkBreakdown.work_type !== null) {
                return selectedWorkBreakdown.work_type.id || '';
            }
            return selectedWorkBreakdown.work_type_id || selectedWorkBreakdown.work_type || '';
        }
        return '';
    }, [selectedWorkBreakdown]);

    const isInitializedRef = React.useRef(false);

    // Seed on open
    useEffect(() => {
        if (!show) {
            isInitializedRef.current = false;
            setShowWtCreate(false);
            setWtCreateName(''); setWtCreateError(''); setWtCreating(false);
            setValidationErrors({});
            setSelectedWb(null);
            setWbSelectionModalOpen(false);
            return;
        }

        if (!isInitializedRef.current) {
            isInitializedRef.current = true;
            setFormData({
                ...EMPTY,
                project_code: resolvedProjectCode || preselectedProjectCode || '',
                boq_header: preselectedBoqHeaderPk || '',
                work_type: resolvedWorkTypeId || '',
                work_breakdown: selectedWorkBreakdown?.id ? String(selectedWorkBreakdown.id) : '',
            });
            if (selectedWorkBreakdown) {
                setSelectedWb(selectedWorkBreakdown);
            }
        }
    }, [show, preselectedProjectCode, preselectedBoqHeaderPk, selectedWorkBreakdown, resolvedProjectCode, resolvedWorkTypeId]);

    // Reset form fields after "Save and Add Another"
    useEffect(() => {
        if (!show || !resetToken) return;
        setFormData(f => ({
            project_code: f.project_code,
            boq_header: f.boq_header,
            work_type: resolvedWorkTypeId || '',
            work_breakdown: selectedWorkBreakdown?.id ? String(selectedWorkBreakdown.id) : '',
            item_name: '',
            description: '',
            unit: '',
            quantity: '',
            rate: '',
            reference_to_client_BOQ: '',
        }));
        setShowWtCreate(false);
        setWtCreateName('');
        setWtCreateError('');
    }, [resetToken, show, resolvedWorkTypeId, selectedWorkBreakdown]);

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    // ── Cascading Dropdown Schema ──────────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project_code',
            responseKey: 'projects',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
            label: 'Project',
        },
        boq_header: {
            dependsOn: 'project',
            apiKey: 'boq_header',
            queryParamKey: 'boq_header_code',
            responseKey: 'boq_header',
            valueKey: 'pk',
            labelKey: (bh) => bh.code + (bh.title ? ` — ${bh.title}` : ''),
            label: 'BOQ Header',
        },
        work_type: {
            dependsOn: 'project',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            valueKey: 'id',
            labelKey: 'work_type',
            label: 'Work Type',
        },
        work_breakdown: {
            dependsOn: 'project',
            optionalDependsOn: 'work_type',
            apiKey: 'work_breakdown',
            queryParamKey: 'work_breakdown_id',
            responseKey: 'work_breakdown',
            valueKey: 'id',
            labelKey: (wb) => `${wb.name} (${wb.code})`,
            label: 'Work Breakdown',
        },
        uom: {
            dependsOn: 'company',
            apiKey: 'uom',
            queryParamKey: 'uom_id',
            responseKey: 'uom',
            valueKey: 'id',
            labelKey: (u) => `${u.name} (${u.symbol})`,
            label: 'UOM',
        },
    }), []);

    const depConfig = useMemo(() => ({
        company: { value: companyId, queryParamKey: 'company_id' },
        project: { ...dropdownFields.project, value: formData.project_code },
        boq_header: { ...dropdownFields.boq_header, value: formData.boq_header },
        work_type: { ...dropdownFields.work_type, value: formData.work_type },
        work_breakdown: { ...dropdownFields.work_breakdown, value: formData.work_breakdown },
        uom: { ...dropdownFields.uom, value: formData.unit },
    }), [companyId, dropdownFields, formData.project_code, formData.boq_header, formData.work_type, formData.work_breakdown, formData.unit]);

    const { fields, fetchers } = useDependencyDropdowns(
        boqLineItemApi.getUtils,
        depConfig,
        {
            autoFetch: show,
            syncUrl: false,
        }
    );

    const projectField = fields.find(f => f.queryParamKey === 'project_code');
    const boqHeaderField = fields.find(f => f.queryParamKey === 'boq_header_code');
    const workTypeField = fields.find(f => f.queryParamKey === 'work_type_id');
    const uomField = fields.find(f => f.queryParamKey === 'uom_id');

    // Inject preselected project if not present in options
    const projectOptions = useMemo(() => {
        const opts = [...(projectField?.options || [])];
        const projCode = resolvedProjectCode;
        if (projCode && !opts.some((o) => o.value === projCode)) {
            const label = selectedWorkBreakdown?.project?.project_name
                ? `${selectedWorkBreakdown.project.project_name} (${projCode})`
                : selectedWorkBreakdown?.project_name
                    ? `${selectedWorkBreakdown.project_name} (${projCode})`
                    : projCode;
            opts.push({
                value: projCode,
                label: label,
            });
        }
        return opts;
    }, [projectField?.options, selectedWorkBreakdown, resolvedProjectCode]);

    // Inject preselected work type if not present in options
    const workTypeOptions = useMemo(() => {
        const opts = [...(workTypeField?.options || [])];
        const preSelectedWt = selectedWorkBreakdown?.work_type;
        const wtId = String(resolvedWorkTypeId);
        if (wtId && !opts.some((o) => o.value === wtId)) {
            let label = 'Work Type';
            if (preSelectedWt && typeof preSelectedWt === 'object') {
                label = preSelectedWt.work_type || preSelectedWt.name || '';
            } else if (selectedWorkBreakdown?.work_type_name) {
                label = selectedWorkBreakdown.work_type_name;
            } else {
                label = `Work Type #${wtId}`;
            }
            opts.push({
                value: wtId,
                label: label,
            });
        }
        return opts;
    }, [workTypeField?.options, selectedWorkBreakdown, resolvedWorkTypeId]);

    const handleProjectChange = (code) => {
        setFormData(f => ({ ...f, project_code: code, boq_header: '', work_type: '', work_breakdown: '' }));
        setSelectedWb(null);
    };

    const handleWorkTypeChange = (val) => {
        setFormData(f => ({ ...f, work_type: val, work_breakdown: '' }));
        setSelectedWb(null);
    };

    const estimatedCost = ceilTo3Decimals((Number(formData.quantity) || 0) * (Number(formData.rate) || 0));
    const estimatedCostText = formatCeil3Decimals(estimatedCost);

    // Disable flags
    const mainFormDisabled = showWtCreate || submitting;

    const handleWtCreate = async () => {
        setWtCreating(true); setWtCreateError('');
        try {
            const created = await workTypeApi.create({ company: companyId, project: formData.project_code, work_type: wtCreateName.trim() });
            if (fetchers.work_type) await fetchers.work_type();
            const rec = created?.data ?? created;
            const newId = String(rec?.pk ?? rec?.id ?? rec?.work_type_id ?? rec?.work_type?.id ?? '');
            if (newId) handleWorkTypeChange(newId);
            setShowWtCreate(false);
            setWtCreateName('');
            onRefreshUtils?.();
        } catch (err) {
            setWtCreateError(err.message || 'Failed to create work type.');
        } finally {
            setWtCreating(false);
        }
    };

    const handleUnitCreate = async ({ name, symbol }) => {
        const created = await uomApi.create({ company: companyId, name, symbol });
        if (fetchers.uom) await fetchers.uom();
        const rec = created?.data ?? created;
        const newId = String(rec.pk ?? rec.id);
        set('unit', newId);
        onRefreshUtils?.();
        return newId;
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();

        const errors = {};
        if (!formData.project_code) {
            errors.project_code = 'Project is required';
        }
        if (!formData.boq_header) {
            errors.boq_header = 'BOQ Header is required';
        }
        if (!formData.item_name?.trim()) {
            errors.item_name = 'Item Name is required';
        }
        if (!formData.work_breakdown) {
            errors.work_breakdown = 'Work Breakdown is required';
        }
        if (!formData.unit) {
            errors.unit = 'Unit is required';
        }
        if (!formData.quantity || Number(formData.quantity) <= 0) {
            errors.quantity = 'Quantity must be greater than 0';
        }
        if (!formData.rate || Number(formData.rate) < 0) {
            errors.rate = 'Rate cannot be negative';
        }
        if (!formData.description?.trim()) {
            errors.description = 'Description is required';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            return;
        }

        setValidationErrors({});
        onSubmit({
            boq_header: Number(formData.boq_header),
            work_breakdown: Number(formData.work_breakdown),
            item_name: formData.item_name.trim(),
            description: formData.description.trim(),
            unit: formData.unit,
            quantity: ceilTo3Decimals(formData.quantity),
            rate: ceilTo3Decimals(formData.rate),
            estimated_cost: estimatedCost,
            reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
        }, { addNew: pendingAddNew });
    };

    return (
        <>
            <AppModal
                show={show && !wbSelectionModalOpen}
                onHide={onHide}
                title="Add BOQ Item"
                size="lg"
                onSubmit={handleSubmit}
                showFooter={false}
            >
                <Row className="g-3">
                    {/* Project */}
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            options={projectOptions}
                            fetchOptions={projectField?.fetchOptions}
                            value={formData.project_code}
                            onChange={e => {
                                handleProjectChange(e.target.value);
                                if (validationErrors.project_code) {
                                    setValidationErrors(prev => ({ ...prev, project_code: null }));
                                }
                            }}
                            placeholder={projectField?.placeholder || 'Select Project'}
                            label={
                                <span>Project <span className="text-danger">*</span></span>
                            }
                            required
                            showIcon={false}
                            disabled={!!selectedWorkBreakdown || !!preselectedProjectCode || mainFormDisabled || projectField?.disabled}
                            isInvalid={!!validationErrors.project_code}
                            valueKey="value"
                            labelKey="label"
                            hasMore={projectField?.hasMore}
                            nextUrl={projectField?.nextUrl}
                        />
                        {validationErrors.project_code && (
                            <div className="text-danger small mt-1">
                                {validationErrors.project_code}
                            </div>
                        )}
                    </Col>

                    {/* BOQ Header */}
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            options={boqHeaderField?.options || []}
                            fetchOptions={boqHeaderField?.fetchOptions}
                            value={formData.boq_header}
                            onChange={e => {
                                set('boq_header', e.target.value);
                                if (validationErrors.boq_header) {
                                    setValidationErrors(prev => ({ ...prev, boq_header: null }));
                                }
                            }}
                            placeholder={boqHeaderField?.placeholder || 'Select BOQ Header'}
                            label={
                                <span>BOQ Header <span className="text-danger">*</span></span>
                            }
                            required
                            disabled={!formData.project_code || !!preselectedBoqHeaderPk || mainFormDisabled || boqHeaderField?.disabled}
                            showIcon={false}
                            isInvalid={!!validationErrors.boq_header}
                            valueKey="value"
                            labelKey="label"
                            hasMore={boqHeaderField?.hasMore}
                            nextUrl={boqHeaderField?.nextUrl}
                        />
                        {validationErrors.boq_header && (
                            <div className="text-danger small mt-1">
                                {validationErrors.boq_header}
                            </div>
                        )}
                    </Col>

                    {/* Item Name */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Item Name <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="text"
                                value={formData.item_name}
                                onChange={e => {
                                    set('item_name', e.target.value);
                                    if (validationErrors.item_name) {
                                        setValidationErrors(prev => ({ ...prev, item_name: null }));
                                    }
                                }}
                                placeholder="e.g. Excavation or Concrete works…"
                                required
                                isInvalid={!!validationErrors.item_name}
                                disabled={mainFormDisabled}
                            />
                            <Form.Control.Feedback type="invalid">
                                {validationErrors.item_name}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Work Type */}
                    <Col lg={6} md={12}>
                        <Form.Group>
                            <Form.Label>
                                Work Type
                            </Form.Label>
                            <div className="d-flex gap-2 align-items-start">
                                <div className="flex-grow-1">
                                    <UniversalSearchableDropdown
                                        options={workTypeOptions}
                                        fetchOptions={workTypeField?.fetchOptions}
                                        value={formData.work_type}
                                        onChange={e => handleWorkTypeChange(e.target.value)}
                                        placeholder={workTypeField?.placeholder || 'Select Work Type'}
                                        showIcon={false}
                                        disabled={!formData.project_code || !!selectedWorkBreakdown || mainFormDisabled || workTypeField?.disabled}
                                        valueKey="value"
                                        labelKey="label"
                                        hasMore={workTypeField?.hasMore}
                                        nextUrl={workTypeField?.nextUrl}
                                    />
                                </div>
                                {canCreateWorkType && !showWtCreate && !selectedWorkBreakdown && (
                                    <AppButton
                                        variant="outline-primary"
                                        size="sm"
                                        style={{ marginTop: '2px' }}
                                        onClick={() => { setShowWtCreate(true); setWtCreateError(''); }}
                                        disabled={submitting || !formData.project_code}
                                        title="Create new work type"
                                        type="button"
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" />
                                    </AppButton>
                                )}
                            </div>

                            {/* Inline WT create section */}
                            {showWtCreate && (
                                <div className="border rounded p-3 mt-2 bg-light">
                                    <div className="fw-semibold small mb-2 text-primary">
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />New Work Type
                                    </div>
                                    {wtCreateError && (
                                        <Alert variant="danger" className="mb-2 py-2 small">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />{wtCreateError}
                                        </Alert>
                                    )}
                                    <Form.Group className="mb-2">
                                        <Form.Label className="small mb-1">
                                            Name <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            size="md"
                                            value={wtCreateName}
                                            onChange={e => setWtCreateName(e.target.value)}
                                            placeholder="Work type name…"
                                            required
                                            disabled={wtCreating}
                                        />
                                    </Form.Group>
                                    <div className="d-flex gap-2 justify-content-end">
                                        <AppButton
                                            variant="secondary" size="sm" type="button"
                                            disabled={wtCreating}
                                            onClick={() => { setShowWtCreate(false); setWtCreateName(''); setWtCreateError(''); }}
                                        >
                                            Cancel
                                        </AppButton>
                                        <AppButton
                                            variant="primary" size="sm" type="button"
                                            disabled={wtCreating || !wtCreateName.trim()}
                                            onClick={handleWtCreate}
                                        >
                                            {wtCreating ? 'Saving…' : 'Save'}
                                        </AppButton>
                                    </div>
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Work Breakdown */}
                    <Col lg={6} md={12}>
                        <Form.Group>
                            <Form.Label>
                                Work Breakdown <span className="text-danger">*</span>
                            </Form.Label>
                            <div
                                className="position-relative"
                                style={{ cursor: (!formData.project_code || !formData.work_type || mainFormDisabled) ? 'not-allowed' : 'pointer' }}
                            >
                                <Form.Control
                                    type="text"
                                    readOnly
                                    value={selectedWb ? `${selectedWb.name} (${selectedWb.code})` : ''}
                                    placeholder={
                                        !formData.project_code
                                            ? 'Select Project first'
                                            : !formData.work_type
                                                ? 'Select Work Type first'
                                                : 'Select Work Breakdown...'
                                    }
                                    onClick={() => {
                                        if (formData.project_code && formData.work_type && !mainFormDisabled) {
                                            setWbSelectionModalOpen(true);
                                        }
                                    }}
                                    isInvalid={!!validationErrors.work_breakdown}
                                    disabled={mainFormDisabled}
                                    style={{
                                        paddingRight: selectedWb ? '55px' : '35px',
                                        cursor: (!formData.project_code || !formData.work_type || mainFormDisabled) ? 'not-allowed' : 'pointer'
                                    }}
                                />
                                <div
                                    className="position-absolute end-0 top-50 translate-middle-y d-flex align-items-center gap-1 me-2"
                                    style={{ pointerEvents: 'none' }}
                                >
                                    <IconifyIcon icon="solar:alt-arrow-down-broken" className="text-muted fs-16" />
                                </div>

                                {selectedWb && !mainFormDisabled && (
                                    <button
                                        type="button"
                                        className="btn btn-link p-0 position-absolute end-0 top-50 translate-middle-y d-flex align-items-center justify-content-center me-4"
                                        style={{
                                            width: '24px',
                                            height: '24px',
                                            zIndex: 4
                                        }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            set('work_breakdown', '');
                                            setSelectedWb(null);
                                        }}
                                    >
                                        <IconifyIcon icon="solar:close-circle-bold-duotone" className="text-danger fs-18" />
                                    </button>
                                )}
                            </div>
                            {validationErrors.work_breakdown && (
                                <div className="text-danger small mt-1">
                                    {validationErrors.work_breakdown}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Unit */}
                    <Col lg={3} md={6}>
                        <Form.Group>
                            <Form.Label>
                                Unit <span className="text-danger">*</span>
                            </Form.Label>
                            {canCreateUnit ? (
                                <CreatableSearchSelect
                                    options={uomField?.options || []}
                                    fetchOptions={uomField?.fetchOptions}
                                    value={formData.unit}
                                    onChange={e => {
                                        set('unit', e.target.value);
                                        if (validationErrors.unit) {
                                            setValidationErrors(prev => ({ ...prev, unit: null }));
                                        }
                                    }}
                                    onCreate={handleUnitCreate}
                                    placeholder="Select Unit"
                                    disabled={mainFormDisabled || uomField?.disabled}
                                    isInvalid={!!validationErrors.unit}
                                    valueKey="value"
                                    labelKey="label"
                                    hasMore={uomField?.hasMore}
                                    nextUrl={uomField?.nextUrl}
                                />
                            ) : (
                                <UniversalSearchableDropdown
                                    options={uomField?.options || []}
                                    fetchOptions={uomField?.fetchOptions}
                                    value={formData.unit}
                                    onChange={e => {
                                        set('unit', e.target.value);
                                        if (validationErrors.unit) {
                                            setValidationErrors(prev => ({ ...prev, unit: null }));
                                        }
                                    }}
                                    placeholder="Select Unit"
                                    showIcon={false}
                                    disabled={mainFormDisabled || uomField?.disabled}
                                    isInvalid={!!validationErrors.unit}
                                    valueKey="value"
                                    labelKey="label"
                                    hasMore={uomField?.hasMore}
                                    nextUrl={uomField?.nextUrl}
                                />
                            )}
                            {validationErrors.unit && (
                                <div className="text-danger small mt-1">
                                    {validationErrors.unit}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Quantity */}
                    <Col lg={3} md={6}>
                        <Form.Group>
                            <Form.Label>Quantity <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="number"
                                min={0}
                                step="any"
                                value={formData.quantity}
                                onChange={e => {
                                    set('quantity', e.target.value);
                                    if (validationErrors.quantity) {
                                        setValidationErrors(prev => ({ ...prev, quantity: null }));
                                    }
                                }}
                                placeholder="0.000"
                                required
                                isInvalid={!!validationErrors.quantity}
                                disabled={mainFormDisabled}
                            />
                            <Form.Control.Feedback type="invalid">
                                {validationErrors.quantity}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Rate */}
                    <Col lg={3} md={6}>
                        <Form.Group>
                            <Form.Label>Rate <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="number"
                                min={0}
                                step="any"
                                value={formData.rate}
                                onChange={e => {
                                    set('rate', e.target.value);
                                    if (validationErrors.rate) {
                                        setValidationErrors(prev => ({ ...prev, rate: null }));
                                    }
                                }}
                                placeholder="0.000"
                                required
                                isInvalid={!!validationErrors.rate}
                                disabled={mainFormDisabled}
                            />
                            <Form.Control.Feedback type="invalid">
                                {validationErrors.rate}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Estimated Cost */}
                    <Col lg={3} md={6}>
                        <Form.Group>
                            <Form.Label>Estimated Cost</Form.Label>
                            <Form.Control type="text" value={estimatedCostText} readOnly className="bg-light" />
                        </Form.Group>
                    </Col>

                    {/* Description */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Description <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                value={formData.description}
                                onChange={e => {
                                    set('description', e.target.value);
                                    if (validationErrors.description) {
                                        setValidationErrors(prev => ({ ...prev, description: null }));
                                    }
                                }}
                                placeholder="Item description…"
                                required
                                isInvalid={!!validationErrors.description}
                                disabled={mainFormDisabled}
                            />
                            <Form.Control.Feedback type="invalid">
                                {validationErrors.description}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Reference to Client BOQ */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Reference to Client BOQ</Form.Label>
                            <Form.Control
                                value={formData.reference_to_client_BOQ}
                                onChange={e => set('reference_to_client_BOQ', e.target.value)}
                                placeholder="e.g. Client BOQ ref…"
                                disabled={mainFormDisabled}
                            />
                        </Form.Group>
                    </Col>
                </Row>

                <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                    <AppButton
                        variant="secondary"
                        onClick={onHide}
                        disabled={submitting || showWtCreate}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        type="submit"
                        onClick={() => setPendingAddNew(false)}
                        disabled={submitting || showWtCreate}
                    >
                        {submitting && submittingAction === 'save' ? (
                            <>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                Add Item
                            </>
                        )}
                    </AppButton>
                    {showSaveAndNew && (
                        <AppButton
                            variant="outline-primary"
                            type="submit"
                            onClick={() => setPendingAddNew(true)}
                            disabled={submitting || showWtCreate}
                        >
                            {submitting && submittingAction === 'saveAndNew' ? (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Saving…
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                    Save and Add Another
                                </>
                            )}
                        </AppButton>
                    )}
                </div>
            </AppModal>

            {wbSelectionModalOpen && (
                <SelectWorkBreakdownModal
                    show={wbSelectionModalOpen}
                    onHide={() => setWbSelectionModalOpen(false)}
                    onSelect={(wbNode) => {
                        setSelectedWb(wbNode);
                        set('work_breakdown', String(wbNode.id));
                        if (validationErrors.work_breakdown) {
                            setValidationErrors(prev => ({ ...prev, work_breakdown: null }));
                        }
                        setWbSelectionModalOpen(false);
                    }}
                    companyId={companyId}
                    preselectedProjectCode={formData.project_code}
                    preselectedWorkTypeId={formData.work_type}
                />
            )}
        </>
    );
};

export default CreateBoqItemModal;
