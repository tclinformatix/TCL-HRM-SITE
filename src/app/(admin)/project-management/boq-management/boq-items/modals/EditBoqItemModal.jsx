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

const EditBoqItemModal = ({
    show,
    onHide,
    onSubmit,
    item,
    companyId = '',
    canCreateWorkType = false,
    canCreateUnit = false,
    submitting = false,
    onRefreshUtils,
}) => {
    const [formData, setFormData] = useState({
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
    });

    // ── Inline WT create state ─────────────────────────────────────────────────
    const [showWtCreate, setShowWtCreate] = useState(false);
    const [wtCreateName, setWtCreateName] = useState('');
    const [wtCreateError, setWtCreateError] = useState('');
    const [wtCreating, setWtCreating] = useState(false);

    // ── Inline WB create state ─────────────────────────────────────────────────
    const [validationErrors, setValidationErrors] = useState({});

    const [wbSelectionModalOpen, setWbSelectionModalOpen] = useState(false);
    const [selectedWb, setSelectedWb] = useState(null);

    const isInitializedRef = React.useRef(false);

    // Seed on open with item values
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

        if (item && !isInitializedRef.current) {
            isInitializedRef.current = true;
            setFormData({
                project_code: item.project_code || '',
                boq_header: item.boq_header_pk ?? item.boq_header ?? '',
                work_type: item.work_type?.id ?? item.work_type_id ?? item.work_type ?? '',
                // The detail serializer nests work breakdown as `{ pk, work_type, name, code }`,
                // so read `pk` first — falling through to the raw object here sends NaN -> null
                // on save and silently clears the FK.
                work_breakdown: item.work_breakdown?.pk ?? item.work_breakdown?.id ?? item.work_breakdown ?? '',
                item_name: item.item_name ?? '',
                description: item.description ?? '',
                unit: item.unit ?? '',
                quantity: item.quantity ?? '',
                rate: item.rate ?? '',
                reference_to_client_BOQ: item.reference_to_client_BOQ ?? '',
            });
            if (item.work_breakdown) {
                setSelectedWb(item.work_breakdown);
            }
        }
    }, [show, item]);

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
        uom: { ...dropdownFields.uom, value: formData.unit },
    }), [companyId, dropdownFields, formData.project_code, formData.boq_header, formData.work_type, formData.unit]);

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

    // Resolve the work type ID once workTypeField options load
    useEffect(() => {
        if (!show || !item || formData.work_type) return;
        const wtName = item.work_breakdown?.work_type;
        if (!wtName) return;
        const optionsList = workTypeField?.options || [];
        const match = optionsList.find((opt) => opt.work_type === wtName || opt.label === wtName);
        if (match) {
            set('work_type', String(match.value));
        }
    }, [show, item, workTypeField?.options, formData.work_type]);

    const handleProjectChange = (code) => {
        setFormData(f => ({ ...f, project_code: code, boq_header: '', work_type: '', work_breakdown: '' }));
        setSelectedWb(null);
    };

    const handleWorkTypeChange = (val) => {
        setFormData(f => ({ ...f, work_type: val, work_breakdown: '' }));
        setSelectedWb(null);
        if (validationErrors.work_type) {
            setValidationErrors(prev => ({ ...prev, work_type: null }));
        }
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
        if (!formData.work_type) {
            errors.work_type = 'Work Type is required';
        }
        const workBreakdownId = Number(formData.work_breakdown);
        if (!formData.work_breakdown || !Number.isFinite(workBreakdownId)) {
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
            work_breakdown: workBreakdownId,
            item_name: formData.item_name.trim(),
            description: formData.description.trim(),
            unit: formData.unit,
            quantity: ceilTo3Decimals(formData.quantity),
            rate: ceilTo3Decimals(formData.rate),
            estimated_cost: estimatedCost,
            reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
        });
    };

    return (
        <>
        <AppModal
            show={show && !wbSelectionModalOpen}
            onHide={onHide}
            title="Edit BOQ Item"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={submitting || showWtCreate}
        >
            <Row className="g-3">
                {/* Project */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        options={projectField?.options || []}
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
                        disabled={true}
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
                        disabled={true}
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
                            Work Type <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="d-flex gap-2 align-items-start">
                            <div className="flex-grow-1">
                                <UniversalSearchableDropdown
                                    options={workTypeField?.options || []}
                                    fetchOptions={workTypeField?.fetchOptions}
                                    value={formData.work_type}
                                    onChange={e => handleWorkTypeChange(e.target.value)}
                                    placeholder={workTypeField?.placeholder || 'Select Work Type'}
                                    required
                                    showIcon={false}
                                    disabled={!formData.project_code || mainFormDisabled || workTypeField?.disabled}
                                    isInvalid={!!validationErrors.work_type}
                                    valueKey="value"
                                    labelKey="label"
                                    hasMore={workTypeField?.hasMore}
                                    nextUrl={workTypeField?.nextUrl}
                                />
                                {validationErrors.work_type && (
                                    <div className="text-danger small mt-1">
                                        {validationErrors.work_type}
                                    </div>
                                )}
                            </div>
                            {canCreateWorkType && !showWtCreate && (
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

export default EditBoqItemModal;
