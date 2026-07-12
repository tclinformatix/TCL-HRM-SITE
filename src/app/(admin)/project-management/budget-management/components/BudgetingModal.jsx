'use client';

import { useState, useEffect, useRef } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqBudgetingApi } from '../utils/budgetApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';

// ─────────────────────────────────────────────────────────────────────────────
const BudgetingModal = ({
    show,
    mode,               // 'create' | 'edit'
    item,               // row object (edit only)
    onHide,
    onSave,
    submitting,
    error,
    preselectedCompany = '',
}) => {
    const [formData,      setFormData]      = useState({
 project: '',
boqHeader: '',
boqItem: '',
title: '',
vat: '' 
});
    const [projects,      setProjects]      = useState([]);
    const [boqHeaders,    setBoqHeaders]    = useState([]);
    const [boqItems,      setBoqItems]      = useState([]);
    const [projLoading,   setProjLoading]   = useState(false);
    const [boqHdrLoading, setBoqHdrLoading] = useState(false);
    const [boqItemLoading, setBoqItemLoading] = useState(false);

    // Tracks the last title value we auto-filled from a selected BOQ item,
    // so we only keep overwriting the title while the user hasn't typed their own.
    const autoFilledTitleRef = useRef('');

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData({
 project: '',
boqHeader: '',
boqItem: '',
title: '',
vat: '' 
});
            setBoqHeaders([]);
            setBoqItems([]);
            autoFilledTitleRef.current = '';
            if (preselectedCompany) loadProjects(preselectedCompany);
        } else if (mode === 'edit' && item) {
            setFormData({
                project:   item.boq_header_project_code || '',
                boqHeader: item.boq_header_pk           || '',
                boqItem:   '',
                title:     item.title                   || '',
                vat:       item.vat !== undefined && item.vat !== null ? String(item.vat) : '',
            });
            setBoqHeaders([]);
            setBoqItems([]);
        }
    }, [show, mode, item, preselectedCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Loaders ───────────────────────────────────────────────────────────────
    const loadProjects = async (companyId) => {
        setProjLoading(true);
        setProjects([]);
        setBoqHeaders([]);
        setBoqItems([]);
        try {
            const data = await boqBudgetingApi.getUtils({ companyId });
            setProjects(data.projects || []);
        } catch {
            setProjects([]);
        } finally {
            setProjLoading(false);
        }
    };

    const loadBoqHeaders = async (companyId, projectCode) => {
        setBoqHdrLoading(true);
        setBoqHeaders([]);
        setBoqItems([]);
        try {
            const data = await boqBudgetingApi.getUtils({
 companyId,
projectCode 
});
            setBoqHeaders(data.boq_headers || []);
        } catch {
            setBoqHeaders([]);
        } finally {
            setBoqHdrLoading(false);
        }
    };

    const loadBoqItems = async (companyId, projectCode, boqHeaderPk) => {
        setBoqItemLoading(true);
        setBoqItems([]);
        try {
            const data = await boqBudgetingApi.getUtils({
 companyId,
projectCode,
boqHeaderPk 
});
            setBoqItems(data.boq_header_items || []);
        } catch {
            setBoqItems([]);
        } finally {
            setBoqItemLoading(false);
        }
    };

    const set = (key, val) => setFormData(f => ({
 ...f,
[key]: val 
}));

    const handleProjectChange = (val) => {
        setFormData(f => {
            const shouldClearTitle = !f.title || f.title === autoFilledTitleRef.current;
            return {
 ...f,
project: val,
boqHeader: '',
boqItem: '',
title: shouldClearTitle ? '' : f.title 
};
        });
        autoFilledTitleRef.current = '';
        setBoqHeaders([]);
        setBoqItems([]);
        if (val) loadBoqHeaders(preselectedCompany, val);
    };

    const handleBoqHeaderChange = (val) => {
        setFormData(f => {
            const shouldClearTitle = !f.title || f.title === autoFilledTitleRef.current;
            return {
 ...f,
boqHeader: val,
boqItem: '',
title: shouldClearTitle ? '' : f.title 
};
        });
        autoFilledTitleRef.current = '';
        setBoqItems([]);
        if (val) {
            loadBoqItems(preselectedCompany, formData.project, val);
        }
    };

    const handleBoqItemChange = (val) => {
        const boqItem = boqItems.find(bi => String(bi.id) === String(val));
        const itemTitle = boqItem?.item_name || boqItem?.code || '';
        setFormData(f => {
            const shouldAutoFill = !f.title || f.title === autoFilledTitleRef.current;
            return {
 ...f,
boqItem: val,
title: shouldAutoFill ? itemTitle : f.title 
};
        });
        autoFilledTitleRef.current = itemTitle;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            title: formData.title.trim(),
            vat:   formData.vat !== '' ? Number(formData.vat) : 0,
        };
        if (mode === 'create') {
            onSave({
                boq_header_line: String(formData.boqItem),
                ...payload
            });
        } else {
            onSave(payload);
        }
    };

    useEffect(() => {
        if (error) window.scrollTo({
 top: 0,
behavior: 'smooth' 
});
    }, [error]);

    const isEdit = mode === 'edit';

    const TITLE = {
        create: {
 icon: 'solar:add-circle-broken',
label: 'Create Budgeting Header' 
},
        edit:   {
 icon: 'solar:pen-2-broken',
label: 'Edit Budgeting Header'   
},
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    const projectOptions   = useOpt(projects, 'project_code', 'project_name');
    const boqHeaderOptions = useOpt(boqHeaders, 'id', h => `${h.code} — ${h.title}`);
    const boqItemOptions   = useOpt(boqItems, 'id', 'code');

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{label}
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
                                {isEdit ? (
                                    <>
                                        <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                                        <Form.Control value={item?.boq_header_project_code || '—'} disabled />
                                        <Form.Text className="text-muted">Project cannot be changed after creation.</Form.Text>
                                    </>
                                ) : (
                                    <>
                                        <UniversalSearchableDropdown
                                            options={projectOptions}
                                            value={formData.project}
                                            onChange={e => handleProjectChange(e.target.value)}
                                            placeholder={projLoading ? 'Loading projects…' : 'Select Project'}
                                            label={
                                                <span>
                                                    Project <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            disabled={projLoading}
                                            showIcon={false}
                                        />
                                        {!projLoading && projects.length === 0 && preselectedCompany && (
                                            <Form.Text className="text-warning">No projects found for this company.</Form.Text>
                                        )}
                                    </>
                                )}
                            </Form.Group>
                        </Col>

                        {/* BOQ Header */}
                        <Col md={6}>
                            <Form.Group>
                                {isEdit ? (
                                    <>
                                        <Form.Label>BOQ Header <span className="text-danger">*</span></Form.Label>
                                        <Form.Control value={item?.boq_header_code || '—'} disabled />
                                        <Form.Text className="text-muted">BOQ header cannot be changed after creation.</Form.Text>
                                    </>
                                ) : (
                                    <>
                                        <UniversalSearchableDropdown
                                            options={boqHeaderOptions}
                                            value={formData.boqHeader}
                                            onChange={e => handleBoqHeaderChange(e.target.value)}
                                            placeholder={
                                                !formData.project
                                                    ? 'Select project first'
                                                    : boqHdrLoading
                                                        ? 'Loading BOQ headers…'
                                                        : 'Select BOQ Header'
                                            }
                                            label={
                                                <span>
                                                    BOQ Header <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            disabled={!formData.project || boqHdrLoading}
                                            showIcon={false}
                                        />
                                        {!boqHdrLoading && formData.project && boqHeaders.length === 0 && (
                                            <Form.Text className="text-warning">No BOQ headers found for this project.</Form.Text>
                                        )}
                                    </>
                                )}
                            </Form.Group>
                        </Col>

                        {/* BOQ Item */}
                        {!isEdit && (
                            <Col md={6}>
                                <Form.Group>
                                    <UniversalSearchableDropdown
                                        options={boqItemOptions}
                                        value={formData.boqItem}
                                        onChange={e => handleBoqItemChange(e.target.value)}
                                        placeholder={
                                            !formData.boqHeader
                                                ? 'Select BOQ header first'
                                                : boqItemLoading
                                                    ? 'Loading BOQ items…'
                                                    : 'Select BOQ Item'
                                        }
                                        label={
                                            <span>
                                                BOQ Item <span className="text-danger">*</span>
                                            </span>
                                        }
                                        required
                                        disabled={!formData.boqHeader || boqItemLoading}
                                        showIcon={false}
                                    />
                                    {!boqItemLoading && formData.boqHeader && boqItems.length === 0 && (
                                        <Form.Text className="text-warning">No BOQ items found for this BOQ header.</Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        )}

                        {/* Title */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Title <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    value={formData.title}
                                    onChange={e => set('title', e.target.value)}
                                    placeholder="e.g. Phase 1 Budget"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* VAT (%) */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>VAT (%)</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="any"
                                    value={formData.vat}
                                    onChange={e => set('vat', e.target.value)}
                                    placeholder="e.g. 15"
                                />
                            </Form.Group>
                        </Col>

                    </Row>

                    <Alert variant="info" className="mb-0 mt-3">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        <small>
                            <strong>Note:</strong> The budgeting header code is auto-generated by the system.
                            {isEdit && ' Project and BOQ header cannot be changed after creation.'}
                        </small>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                    <AppButton
                        variant="primary"
                        type="submit"
                        disabled={submitting || projLoading || boqHdrLoading || boqItemLoading}
                    >
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Create Budgeting Header'}</>
                        }
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default BudgetingModal;
