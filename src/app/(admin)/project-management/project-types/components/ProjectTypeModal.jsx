'use client';

import { useState, useEffect } from 'react';
import { Modal, Form, Alert, Row, Col, Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectTypeApi } from '../utils/projectTypeApi';
import { useRouter } from 'next/navigation';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
    company:   '',
    type_name: '',
};

// ─── Component ────────────────────────────────────────────────────────────────

const ProjectTypeModal = ({
    show,
    mode,                    // 'create' | 'edit' | 'view'
    projectType,             // row object from the list (partial data)
    onHide,
    onSave,
    submitting,
    error,
    companies    = [],
    preselectedCompany = '',
    utilsLoading = false,
}) => {

    const router = useRouter();

    const [formData,     setFormData]     = useState(EMPTY_FORM);
    const [detail,       setDetail]       = useState(null);   // full getById response
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError,  setDetailError]  = useState('');

    // ── Seed / fetch on open ──────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        setDetailError('');
        setDetail(null);

        if (mode === 'create') {
            setFormData({ company: preselectedCompany || '', type_name: '' });
            return;
        }

        // edit / view — seed form from the list-row data first (instant feedback)
        if (projectType) {
            setFormData({
                // company id lives on the list row as company (UUID) only in edit;
                // for view we show company_name via detail fetch
                company:   projectType.company   || preselectedCompany || '',
                type_name: projectType.type_name || '',
            });

            // Fetch full detail (needed for view's projects table; also gives us
            // the company UUID we need for the edit form select)
            fetchDetail(projectType.id);
        }
    }, [show, mode, projectType, preselectedCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Detail fetch ──────────────────────────────────────────────────────────
    const fetchDetail = async (id) => {
        setDetailLoading(true);
        setDetailError('');
        try {
            const data = await projectTypeApi.getById(id);
            setDetail(data);
            // Backfill company UUID from detail (the list row only has company_name)
            setFormData(prev => ({
                ...prev,
                company: data.company?.id || prev.company,
            }));
        } catch (err) {
            setDetailError(err.message || 'Failed to load project type details.');
        } finally {
            setDetailLoading(false);
        }
    };

    // ── Form handler ──────────────────────────────────────────────────────────
    const handleChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            // POST body: { company, type_name }
            onSave({ company: formData.company, type_name: formData.type_name.trim() });
        } else {
            // PATCH body: { type_name }
            onSave({ type_name: formData.type_name.trim() });
        }
    };

    // ── Scroll error into view ────────────────────────────────────────────────
    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    // ── Derived ───────────────────────────────────────────────────────────────
    const isReadOnly = mode === 'view';

    const projects = detail?.projects || [];

    const TITLE_MAP = {
        create: { icon: 'solar:add-circle-broken',  label: 'Create Project Type'      },
        edit:   { icon: 'solar:pen-2-broken',        label: 'Edit Project Type'         },
        view:   { icon: 'solar:eye-broken',          label: 'View Project Type Details' },
    };
    const { icon: titleIcon, label: titleLabel } = TITLE_MAP[mode] ?? TITLE_MAP.view;

    const companyOptions = useOpt(companies, 'id', 'company_name');

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={titleIcon} className="me-2" />
                    {titleLabel}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>

                    {/* ── API / submit error ─────────────────────────── */}
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}

                    {/* ── Detail fetch error ─────────────────────────── */}
                    {detailError && (
                        <Alert variant="warning" className="mb-3">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            {detailError}
                        </Alert>
                    )}

                    {/* ── Utils still loading ────────────────────────── */}
                    {utilsLoading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Loading data…
                        </Alert>
                    )}

                    <Row>

                        {/* ── Company ───────────────────────────────── */}
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                {isReadOnly && (
                                    <Form.Label>
                                        Company <span className="text-danger">*</span>
                                    </Form.Label>
                                )}

                                {isReadOnly ? (
                                    /* View: show name from detail; fallback to list-row name */
                                    <Form.Control
                                        value={
                                            detailLoading
                                                ? 'Loading…'
                                                : detail?.company?.company_name
                                                    || projectType?.company_name
                                                    || '—'
                                        }
                                        disabled
                                    />
                                ) : (
                                    <UniversalSearchableDropdown
                                        options={companyOptions}
                                        value={formData.company}
                                        onChange={e => handleChange('company', e.target.value)}
                                        placeholder="Select Company"
                                        label={
                                            <span>
                                                Company <span className="text-danger">*</span>
                                            </span>
                                        }
                                        required
                                        disabled={mode === 'edit' || utilsLoading}
                                        showIcon={false}
                                    />
                                )}

                                {mode === 'edit' && (
                                    <Form.Text className="text-muted">
                                        Company cannot be changed after creation.
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        {/* ── Type Name ─────────────────────────────── */}
                        <Col md={mode === 'view' ? 8 : 12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Type Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    name="type_name"
                                    value={formData.type_name}
                                    onChange={e => handleChange('type_name', e.target.value)}
                                    placeholder="e.g. Residential, Commercial, Infrastructure"
                                    required
                                    disabled={isReadOnly}
                                />
                            </Form.Group>
                        </Col>

                        {/* ── Project Count badge (view only) ───────── */}
                        {mode === 'view' && (
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Total Projects</Form.Label>
                                    <div className="form-control d-flex align-items-center" style={{ cursor: 'default' }}>
                                        {detailLoading ? (
                                            <Spinner animation="border" size="sm" variant="primary" />
                                        ) : (
                                            <>
                                                <Badge bg="primary" className="bg-opacity-10 text-primary me-2 fs-6 fw-semibold">
                                                    {projects.length}
                                                </Badge>
                                                <span className="text-muted small">
                                                    project{projects.length !== 1 ? 's' : ''} assigned
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>
                        )}

                        {/* ── Projects table (view mode only) ───────── */}
                        {mode === 'view' && (
                            <Col md={12}>
                                <Form.Group className="mb-1">
                                    <Form.Label className="mb-2">
                                        Assigned Projects
                                    </Form.Label>

                                    {detailLoading ? (
                                        <div className="d-flex align-items-center gap-2 py-3 text-muted border rounded px-3 bg-light">
                                            <Spinner animation="border" size="sm" variant="primary" />
                                            <span>Loading projects…</span>
                                        </div>
                                    ) : projects.length === 0 ? (
                                        <div className="text-center py-4 border rounded bg-light text-muted">
                                            <IconifyIcon
                                                icon="solar:inbox-broken"
                                                style={{ fontSize: 32 }}
                                                className="d-block mx-auto mb-1"
                                            />
                                            <small>No projects are assigned to this type yet.</small>
                                        </div>
                                    ) : (
                                        <div className="table-responsive border rounded">
                                            <Table hover size="sm" className="mb-0">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th style={{ width: 40 }} className="text-muted ps-3">#</th>
                                                        <th>Project Code</th>
                                                        <th>Project Name</th>
                                                        <th className="text-end pe-3">Project Value</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {projects.map((p, i) => (
                                                        <tr key={p.project_code ?? i} onClick={() => router.push(`project-works/${p.project_code}`)} style={{ cursor: 'pointer' }}>
                                                            <td className="text-muted ps-3">{i + 1}</td>
                                                            <td>
                                                                <Badge
                                                                    bg="secondary"
                                                                    className="bg-opacity-10 text-secondary fw-normal font-monospace"
                                                                >
                                                                    {p.project_code ?? '—'}
                                                                </Badge>
                                                            </td>
                                                            <td>{p.project_name ?? '—'}</td>
                                                            <td className="text-end pe-3">
                                                                {p.project_value && p.project_value !== 'None'
                                                                    ? p.project_value
                                                                    : <span className="text-muted">—</span>
                                                                }
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                        )}
                    </Row>

                    {/* ── Info note (create / edit only) ────────────── */}
                    {!isReadOnly && (
                        <Alert variant="info" className="mb-0 mt-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <small>
                                <strong>Note:</strong> The company assignment cannot be changed.
                            </small>
                        </Alert>
                    )}

                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                        {isReadOnly ? 'Close' : 'Cancel'}
                    </AppButton>

                    {!isReadOnly && (
                        <AppButton
                            variant="primary"
                            type="submit"
                            disabled={submitting || utilsLoading}
                        >
                            {submitting ? (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Saving…
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                    {mode === 'create' ? 'Create Project Type' : 'Save Changes'}
                                </>
                            )}
                        </AppButton>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ProjectTypeModal;