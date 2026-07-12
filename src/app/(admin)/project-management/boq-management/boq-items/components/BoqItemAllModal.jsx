'use client';

import { useState, useEffect } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqLineItemApi } from '../utils/boqItemApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter';
import { workBreakdownApi } from '@/app/(admin)/project-management/work-breakdown/utils/workBreakdownApi';
import { workTypeApi } from '@/app/(admin)/project-management/work-type/utils/workTypeApi';

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemAllModal = ({
    show,
    mode,                   // 'create' | 'edit'
    item,                   // full item from getById (edit only)
    onHide,
    onSave,
    submitting,
    error,
    workBreakdowns = [],
    units = [],
    projects = [],
    companyId = '',
    initialProjectCode = '',
    initialBoqHeaderPk = '',
    workTypes = [],
    canCreateWorkBreakdown = false,
    canCreateWorkType = false,
    onRefreshUtils,
}) => {
    const EMPTY = {
        project_code: '',
        boq_header: '',
        work_breakdown: '',
        item_name: '',
        description: '',
        unit: '',
        quantity: '',
        rate: '',
        reference_to_client_BOQ: '',
    };

    const [formData, setFormData] = useState(EMPTY);
    const [boqHeaders, setBoqHeaders] = useState([]);
    const [boqHeadersLoading, setBoqHeadersLoading] = useState(false);

    // ── Inline WB create state ────────────────────────────────────────────────
    const [showWbCreate, setShowWbCreate] = useState(false);
    const [wbCreateWorkType, setWbCreateWorkType] = useState('');
    const [wbCreateName, setWbCreateName] = useState('');
    const [wbCreateError, setWbCreateError] = useState('');
    const [wbCreating, setWbCreating] = useState(false);

    // ── Inline WT create state (nested inside WB create) ─────────────────────
    const [showWtCreate, setShowWtCreate] = useState(false);
    const [wtCreateName, setWtCreateName] = useState('');
    const [wtCreateError, setWtCreateError] = useState('');
    const [wtCreating, setWtCreating] = useState(false);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) {
            setShowWbCreate(false);
            setWbCreateWorkType(''); setWbCreateName(''); setWbCreateError(''); setWbCreating(false);
            setShowWtCreate(false);
            setWtCreateName(''); setWtCreateError(''); setWtCreating(false);
            return;
        }

        if (mode === 'create') {
            setFormData({
                ...EMPTY,
                project_code: initialProjectCode || '',
                boq_header: initialBoqHeaderPk || '',
            });
            if (!initialProjectCode) setBoqHeaders([]);
        } else if (mode === 'edit' && item) {
            setFormData({
                project_code: (item.project_code ?? initialProjectCode) || '',
                boq_header: item.boq_header_pk ?? item.boq_header ?? '',
                work_breakdown: item.work_breakdown?.pk ?? item.work_breakdown ?? '',
                item_name: item.item_name ?? '',
                description: item.description ?? '',
                unit: item.unit ?? '',
                quantity: item.quantity ?? '',
                rate: item.rate ?? '',
                reference_to_client_BOQ: item.reference_to_client_BOQ ?? '',
            });
        }
    }, [show, mode, item]); // eslint-disable-line react-hooks/exhaustive-deps

    const set = (key, val) => setFormData(f => ({
 ...f,
[key]: val 
}));

    // ── Load BOQ headers when project changes ─────────────────────────────────
    useEffect(() => {
        if (!formData.project_code || !companyId) {
            setBoqHeaders([]);
            return;
        }
        let cancelled = false;
        setBoqHeadersLoading(true);
        (async () => {
            try {
                const data = await boqLineItemApi.getUtils({
                    companyId,
                    projectCode: formData.project_code,
                });
                if (!cancelled) setBoqHeaders(data.boq_headers || []);
            } catch {
                // silently ignore – user will see empty list
            } finally {
                if (!cancelled) setBoqHeadersLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [formData.project_code, companyId]);

    const handleProjectChange = (projectCode) => {
        setFormData(f => ({
 ...f,
project_code: projectCode,
boq_header: '' 
}));
    };

    const estimatedCost = ceilTo3Decimals((Number(formData.quantity) || 0) * (Number(formData.rate) || 0));
    const estimatedCostText = formatCeil3Decimals(estimatedCost);

    // ── Disable flags ─────────────────────────────────────────────────────────
    const mainFormDisabled = showWbCreate || submitting;
    const wbFormDisabled = showWtCreate || wbCreating;

    // ── Handlers ─────────────────────────────────────────────────────────────
    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            boq_header: Number(formData.boq_header),
            work_breakdown: Number(formData.work_breakdown),
            item_name: formData.item_name.trim(),
            description: formData.description.trim(),
            unit: formData.unit,
            quantity: ceilTo3Decimals(formData.quantity),
            rate: ceilTo3Decimals(formData.rate),
            estimated_cost: estimatedCost,
            reference_to_client_BOQ: formData.reference_to_client_BOQ.trim() || undefined,
        });
    };

    const handleWtCreate = async () => {
        setWtCreating(true); setWtCreateError('');
        try {
            const created = await workTypeApi.create({
 company: companyId,
work_type: wtCreateName.trim() 
});
            await onRefreshUtils();
            setWbCreateWorkType(String(created.id));
            setShowWtCreate(false);
            setWtCreateName('');
        } catch (err) {
            setWtCreateError(err.message || 'Failed to create work type.');
        } finally {
            setWtCreating(false);
        }
    };

    const handleWbCreate = async (e) => {
        setWbCreating(true); setWbCreateError('');
        try {
            const created = await workBreakdownApi.create({
 work_type: Number(wbCreateWorkType),
name: wbCreateName.trim() 
});
            await onRefreshUtils();
            set('work_breakdown', String(created.id));
            setShowWbCreate(false);
            setWbCreateWorkType(''); setWbCreateName('');
        } catch (err) {
            setWbCreateError(err.message || 'Failed to create work breakdown.');
        } finally {
            setWbCreating(false);
        }
    };

    const isEdit = mode === 'edit';
    const title = isEdit ? 'Edit BOQ Item' : 'Add BOQ Item';
    const icon = isEdit ? 'solar:pen-2-broken' : 'solar:add-circle-broken';

    const projectOptions = useOpt(projects, 'code', p => `${p.name} (${p.code})`);
    const boqHeaderOptions = useOpt(boqHeaders, 'pk', bh => `${bh.code}${bh.title ? ` — ${bh.title}` : ''}`);
    const workBreakdownOptions = useOpt(workBreakdowns, 'pk', wb => `${wb.name} (${wb.code})`);
    const unitOptions = useOpt(units, 'pk', u => `${u.name} (${u.symbol})`);
    const workTypeOptions = useOpt(workTypes, 'id', wt => wt.work_type);

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{title}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    )}

                    <Row className="g-3">

                        {/* Project */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={projectOptions}
                                    value={formData.project_code}
                                    onChange={e => handleProjectChange(e.target.value)}
                                    placeholder="Select Project"
                                    label={
                                        <span>Project <span className="text-danger">*</span></span>
                                    }
                                    required
                                    showIcon={false}
                                    disabled={mainFormDisabled}
                                />
                            </Form.Group>
                        </Col>

                        {/* BOQ Header */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={boqHeaderOptions}
                                    value={formData.boq_header}
                                    onChange={e => set('boq_header', e.target.value)}
                                    placeholder={
                                        !formData.project_code
                                            ? 'Select a project first'
                                            : boqHeadersLoading
                                                ? 'Loading…'
                                                : 'Select BOQ Header'
                                    }
                                    label={
                                        <span>BOQ Header <span className="text-danger">*</span></span>
                                    }
                                    required
                                    disabled={!formData.project_code || boqHeadersLoading || mainFormDisabled}
                                    showIcon={false}
                                />
                            </Form.Group>
                        </Col>

                        {/* Item Name */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>
                                    Item Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.item_name}
                                    onChange={e => set('item_name', e.target.value)}
                                    placeholder="Item name…"
                                    required
                                    disabled={mainFormDisabled}
                                />
                            </Form.Group>
                        </Col>

                        {/* Work Breakdown */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>
                                    Work Breakdown <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="d-flex gap-2 align-items-start">
                                    <div className="flex-grow-1">
                                        <UniversalSearchableDropdown
                                            options={workBreakdownOptions}
                                            value={formData.work_breakdown}
                                            onChange={e => set('work_breakdown', e.target.value)}
                                            placeholder="Select Work Breakdown"
                                            required
                                            showIcon={false}
                                            disabled={mainFormDisabled}
                                        />
                                    </div>
                                    {canCreateWorkBreakdown && !showWbCreate && (
                                        <AppButton
                                            variant="outline-primary"
                                            size="sm"
                                            style={{ marginTop: '2px' }}
                                            onClick={() => { setShowWbCreate(true); setWbCreateError(''); }}
                                            disabled={submitting}
                                            title="Create new work breakdown"
                                            type="button"
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" />
                                        </AppButton>
                                    )}
                                </div>

                                {/* ── Inline WB create section ── */}
                                {showWbCreate && (
                                    <div className="border rounded p-3 mt-2 bg-light">
                                        <div className="fw-semibold small mb-2 text-primary">
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />New Work Breakdown
                                        </div>
                                        {wbCreateError && (
                                            <Alert variant="danger" className="mb-2 py-2 small">
                                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />{wbCreateError}
                                            </Alert>
                                        )}
                                        <Form>
                                            {/* Work Type row with optional + button */}
                                            <Form.Group className="mb-2">
                                                <Form.Label className="small mb-1">
                                                    Work Type <span className="text-danger">*</span>
                                                </Form.Label>
                                                <div className="d-flex gap-2 align-items-start">
                                                    <div className="flex-grow-1">
                                                        <UniversalSearchableDropdown
                                                            options={workTypeOptions}
                                                            value={wbCreateWorkType}
                                                            onChange={e => setWbCreateWorkType(e.target.value)}
                                                            placeholder="Select Work Type"
                                                            required
                                                            showIcon={false}
                                                            disabled={wbFormDisabled}
                                                        />
                                                    </div>
                                                    {canCreateWorkType && !showWtCreate && (
                                                        <AppButton
                                                            variant="outline-secondary"
                                                            size="sm"
                                                            style={{ marginTop: '2px' }}
                                                            onClick={() => { setShowWtCreate(true); setWtCreateError(''); }}
                                                            disabled={wbFormDisabled}
                                                            title="Create new work type"
                                                            type="button"
                                                        >
                                                            <IconifyIcon icon="solar:add-circle-broken" />
                                                        </AppButton>
                                                    )}
                                                </div>

                                                {/* ── Inline WT create section ── */}
                                                {showWtCreate && (
                                                    <div className="border rounded p-2 mt-2 bg-white">
                                                        <div className="fw-semibold small mb-2 text-secondary">
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />New Work Type
                                                        </div>
                                                        {wtCreateError && (
                                                            <Alert variant="danger" className="mb-2 py-2 small">
                                                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />{wtCreateError}
                                                            </Alert>
                                                        )}
                                                        <Form.Group className="mb-2">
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

                                            <Form.Group className="mb-2">
                                                <Form.Label className="small mb-1">
                                                    Name <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    size="md"
                                                    value={wbCreateName}
                                                    onChange={e => setWbCreateName(e.target.value)}
                                                    placeholder="Work breakdown name…"
                                                    required
                                                    disabled={wbFormDisabled}
                                                />
                                            </Form.Group>
                                            <div className="d-flex gap-2 justify-content-end">
                                                <AppButton
                                                    variant="secondary" size="sm" type="button"
                                                    disabled={wbFormDisabled}
                                                    onClick={() => {
                                                        setShowWbCreate(false);
                                                        setWbCreateWorkType(''); setWbCreateName(''); setWbCreateError('');
                                                    }}
                                                >
                                                    Cancel
                                                </AppButton>
                                                <AppButton
                                                    variant="primary" size="sm" type="button"
                                                    disabled={wbFormDisabled}
                                                    onClick={handleWbCreate}
                                                >
                                                    {wbCreating ? 'Saving…' : 'Save'}
                                                </AppButton>
                                            </div>
                                        </Form>
                                    </div>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Unit */}
                        <Col lg={3} md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={unitOptions}
                                    value={formData.unit}
                                    onChange={e => set('unit', e.target.value)}
                                    placeholder="Select Unit"
                                    label={
                                        <span style={{
 marginBottom: 6,
display: 'inline-block' 
}}>
                                            Unit <span className="text-danger">*</span>
                                        </span>
                                    }
                                    required
                                    showIcon={false}
                                    disabled={mainFormDisabled}
                                />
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
                                    onChange={e => set('quantity', e.target.value)}
                                    placeholder="0.000"
                                    required
                                    disabled={mainFormDisabled}
                                />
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
                                    onChange={e => set('rate', e.target.value)}
                                    placeholder="0.000"
                                    required
                                    disabled={mainFormDisabled}
                                />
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
                                    onChange={e => set('description', e.target.value)}
                                    placeholder="Item description…"
                                    required
                                    disabled={mainFormDisabled}
                                />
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
                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting || showWbCreate}>Cancel</AppButton>
                    <AppButton variant="primary" type="submit" disabled={submitting || showWbCreate}>
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Add Item'}</>
                        }
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default BoqItemAllModal;
