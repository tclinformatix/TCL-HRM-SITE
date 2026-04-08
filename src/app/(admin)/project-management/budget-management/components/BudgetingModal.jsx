import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqBudgetingApi } from '@/utils/projectManagementApi';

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
    const [formData,      setFormData]      = useState({ project: '', boqHeader: '', boqItem: '', title: '' });
    const [projects,      setProjects]      = useState([]);
    const [boqHeaders,    setBoqHeaders]    = useState([]);
    const [boqItems,      setBoqItems]      = useState([]);
    const [projLoading,   setProjLoading]   = useState(false);
    const [boqHdrLoading, setBoqHdrLoading] = useState(false);
    const [boqItemLoading, setBoqItemLoading] = useState(false);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData({ project: '', boqHeader: '', boqItem: '', title: '' });
            setBoqHeaders([]);
            setBoqItems([]);
            if (preselectedCompany) loadProjects(preselectedCompany);
        } else if (mode === 'edit' && item) {
            setFormData({
                project:   item.boq_header_project_code || '',
                boqHeader: item.boq_header_pk           || '',
                boqItem:   '',
                title:     item.title                   || '',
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
            const data = await boqBudgetingApi.getUtils({ companyId, projectCode });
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
            const data = await boqBudgetingApi.getUtils({ companyId, projectCode, boqHeaderPk });
            setBoqItems(data.boq_header_items || []);
        } catch {
            setBoqItems([]);
        } finally {
            setBoqItemLoading(false);
        }
    };

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleProjectChange = (val) => {
        set('project', val);
        set('boqHeader', '');
        set('boqItem', '');
        setBoqHeaders([]);
        setBoqItems([]);
        if (val) loadBoqHeaders(preselectedCompany, val);
    };

    const handleBoqHeaderChange = (val) => {
        set('boqHeader', val);
        set('boqItem', '');
        setBoqItems([]);
        if (val) {
            loadBoqItems(preselectedCompany, formData.project, val);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            onSave({
                boq_header_line: String(formData.boqItem),
                title:           formData.title.trim(),
            });
        } else {
            onSave({ title: formData.title.trim() });
        }
    };

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const isEdit = mode === 'edit';

    const TITLE = {
        create: { icon: 'solar:add-circle-broken',  label: 'Create Budgeting Header' },
        edit:   { icon: 'solar:pen-2-broken',        label: 'Edit Budgeting Header'   },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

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
                                <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                                {isEdit ? (
                                    <>
                                        <Form.Control value={item?.boq_header_project_code || '—'} disabled />
                                        <Form.Text className="text-muted">Project cannot be changed after creation.</Form.Text>
                                    </>
                                ) : (
                                    <>
                                        <Form.Select
                                            value={formData.project}
                                            onChange={e => handleProjectChange(e.target.value)}
                                            required
                                            disabled={projLoading}
                                        >
                                            <option value="">
                                                {projLoading ? 'Loading projects…' : 'Select Project'}
                                            </option>
                                            {projects.map(p => (
                                                <option key={p.project_code} value={p.project_code}>{p.project_name}</option>
                                            ))}
                                        </Form.Select>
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
                                <Form.Label>BOQ Header <span className="text-danger">*</span></Form.Label>
                                {isEdit ? (
                                    <>
                                        <Form.Control value={item?.boq_header_code || '—'} disabled />
                                        <Form.Text className="text-muted">BOQ header cannot be changed after creation.</Form.Text>
                                    </>
                                ) : (
                                    <>
                                        <Form.Select
                                            value={formData.boqHeader}
                                            onChange={e => handleBoqHeaderChange(e.target.value)}
                                            required
                                            disabled={!formData.project || boqHdrLoading}
                                        >
                                            <option value="">
                                                {!formData.project    ? 'Select project first'
                                                    : boqHdrLoading   ? 'Loading BOQ headers…'
                                                    :                   'Select BOQ Header'}
                                            </option>
                                            {boqHeaders.map(h => (
                                                <option key={h.id} value={h.id}>{h.code} — {h.title}</option>
                                            ))}
                                        </Form.Select>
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
                                    <Form.Label>BOQ Item <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.boqItem}
                                        onChange={e => set('boqItem', e.target.value)}
                                        required
                                        disabled={!formData.boqHeader || boqItemLoading}
                                    >
                                        <option value="">
                                            {!formData.boqHeader   ? 'Select BOQ header first'
                                                : boqItemLoading   ? 'Loading BOQ items…'
                                                :                    'Select BOQ Item'}
                                        </option>
                                        {boqItems.map(i => (
                                            <option key={i.id} value={i.id}>{i.code}</option>
                                        ))}
                                    </Form.Select>
                                    {!boqItemLoading && formData.boqHeader && boqItems.length === 0 && (
                                        <Form.Text className="text-warning">No BOQ items found for this BOQ header.</Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        )}

                        {/* Title */}
                        <Col md={isEdit ? 12 : 6}>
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
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
                    <Button
                        variant="primary"
                        type="submit"
                        disabled={submitting || projLoading || boqHdrLoading || boqItemLoading}
                    >
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Create Budgeting Header'}</>
                        }
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default BudgetingModal;
